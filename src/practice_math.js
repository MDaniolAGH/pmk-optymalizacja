/* =====================================================================
   Numerics for the page "Optymalizacja w praktyce" (no DOM): fit with parameter uncertainties,
   ridge regression, mini-batch SGD by epochs, multi-start on a multimodal cost, classifier evaluation.
   ===================================================================== */
const PM = (() => {
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const sdev = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
  const col = (X, j) => X.map(r => r[j]);
  const gram = X => M.JtJ(X), xty = (X, y) => M.Jtr(X, y);
  const mv = (X, w) => X.map(r => M.dot(r, w));
  const rmse = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
  /* eigenvalues of a symmetric matrix, ascending (cyclic Jacobi rotations) */
  function eigSym(A0) {
    const n = A0.length, A = A0.map(r => [...r]);
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      }
    }
    return A.map((r, i) => r[i]).sort((a, b) => a - b);
  }

  /* ---------- 1. exponential recovery: y(t) = yinf + (y0 - yinf) exp(-t / tau), parameters p = (tau, yinf) ---------- */
  const HR = { y0: 172, tau: 70, yinf: 104 };
  const hrModel = (p, t, y0 = HR.y0) => p[1] + (y0 - p[1]) * Math.exp(-t / p[0]);
  function hrData(g, T, sigma) {   // one sample per second with independent Gaussian noise
    const t = [], y = [];
    for (let k = 0; k <= T; k++) { t.push(k); y.push(hrModel([HR.tau, HR.yinf], k) + sigma * g.n()); }
    return { t, y };
  }
  /* Levenberg-Marquardt fit; covariance = s^2 (J^T J)^-1 with s^2 = RSS / (n - 2), the convention of scipy's curve_fit */
  function hrFit(t, y, p0 = [50, 110], y0 = HR.y0) {
    const n = t.length;
    const parts = p => { let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0, rss = 0;
      for (let i = 0; i < n; i++) { const e = Math.exp(-t[i] / p[0]), r = p[1] + (y0 - p[1]) * e - y[i], j1 = (y0 - p[1]) * e * t[i] / (p[0] * p[0]), j2 = 1 - e;
        a11 += j1 * j1; a12 += j1 * j2; a22 += j2 * j2; b1 -= j1 * r; b2 -= j2 * r; rss += r * r; }
      return { a11, a12, a22, b1, b2, rss }; };
    let p = [...p0], cur = parts(p), mu = 1e-3, it = 0;
    for (; it < 200; it++) {
      const d = M.solve([[cur.a11 * (1 + mu), cur.a12], [cur.a12, cur.a22 * (1 + mu)]], [cur.b1, cur.b2]);
      if (!d) { mu *= 10; continue; }
      const q = [Math.min(5000, Math.max(2, p[0] + d[0])), p[1] + d[1]], nx = parts(q);
      if (nx.rss <= cur.rss) { const small = Math.hypot(d[0] / p[0], d[1] / 100) < 1e-10; p = q; cur = nx; mu = Math.max(mu / 10, 1e-12); if (small) break; }
      else { mu *= 10; if (mu > 1e12) break; }
    }
    const det = cur.a11 * cur.a22 - cur.a12 * cur.a12, s2 = cur.rss / (n - 2);
    const cov = [[s2 * cur.a22 / det, -s2 * cur.a12 / det], [-s2 * cur.a12 / det, s2 * cur.a11 / det]];
    const se = [Math.sqrt(cov[0][0]), Math.sqrt(cov[1][1])];
    return { p, rss: cur.rss, s: Math.sqrt(s2), cov, se, rho: cov[0][1] / (se[0] * se[1]), iters: it, n };
  }

  /* ---------- 2. ridge regression ---------- */
  /* standardise the columns with the statistics of the training rows; the intercept is the training mean of y and is not penalised */
  function standardiser(X) { const d = X[0].length, mu = [], sd = []; for (let j = 0; j < d; j++) { const c = col(X, j); mu.push(mean(c)); sd.push(sdev(c)); } return R_ => R_.map(r => r.map((v, j) => (v - mu[j]) / sd[j])); }
  function ridge(G, b, lam) { return M.solve(G.map((r, i) => r.map((v, j) => (i === j ? v + lam : v))), b); }
  const kappa = (ev, lam) => (ev[ev.length - 1] + lam) / (ev[0] + lam);
  /* two nearly collinear features (heart rate, cadence) -> energy expenditure; n calibration minutes */
  const EE2 = { w: [1.5, 1.0], b: 11, rho: 0.97, sigma: 1 };
  function ee2Data(g, n) {
    const raw = [], y = [];
    for (let i = 0; i < n; i++) { const u = g.n(), z2 = EE2.rho * u + Math.sqrt(1 - EE2.rho ** 2) * g.n(); raw.push([u, z2]); y.push(EE2.b + EE2.w[0] * u + EE2.w[1] * z2 + EE2.sigma * g.n()); }
    const Z = standardiser(raw)(raw), ym = mean(y), yc = y.map(v => v - ym), G = gram(Z), b = xty(Z, yc);
    return { Z, y, ym, yc, G, b, ev: eigSym(G), n, cost: (w, lam) => { let s = 0; for (let i = 0; i < n; i++) s += (Z[i][0] * w[0] + Z[i][1] * w[1] - yc[i]) ** 2; return s + lam * (w[0] * w[0] + w[1] * w[1]); } };
  }
  /* twelve watch features driven by three hidden factors, so that many of them measure almost the same thing */
  const EE12 = { d: 12, sigma: 1, b: 11 };
  function ee12Data(seed, ntr, nva = 300, nte = 300) {
    const g = M.rng(seed), d = EE12.d, load = Array.from({ length: d }, (_, j) => { const k = j % 3, r = [0.25 * g.n(), 0.25 * g.n(), 0.25 * g.n()]; r[k] += 1; return r; });
    const draw = n => { const X = [], y = []; for (let i = 0; i < n; i++) { const u = [g.n(), g.n(), g.n()]; X.push(load.map(l => M.dot(l, u) + 0.3 * g.n())); y.push(EE12.b + 2 * u[0] + 0.8 * u[1] + EE12.sigma * g.n()); } return { X, y }; };
    const tr = draw(ntr), va = draw(nva), te = draw(nte), S = standardiser(tr.X), ym = mean(tr.y);
    const Ztr = S(tr.X), Zva = S(va.X), Zte = S(te.X), G = gram(Ztr), b = xty(Ztr, tr.y.map(v => v - ym)), ev = eigSym(G);
    const at = lam => { const w = ridge(G, b, lam), pr = Z => mv(Z, w).map(v => v + ym); return { w, norm: M.norm(w), tr: rmse(pr(Ztr), tr.y), va: rmse(pr(Zva), va.y), te: rmse(pr(Zte), te.y), kappa: kappa(ev, lam) }; };
    return { ntr, ev, at };
  }

  /* ---------- 3. mini-batch SGD by epochs: linear model, mean squared error ---------- */
  function sgdData(seed, n = 400, d = 5) {
    const g = M.rng(seed), wt = [11, 2.0, 0.8, -0.6, 0.4, 0.2], raw = [];
    for (let i = 0; i < n; i++) raw.push(Array.from({ length: d }, () => g.n()));
    const Z = standardiser(raw)(raw), X = Z.map(r => [1, ...r]), y = X.map(r => M.dot(r, wt) + g.n());
    const ord = y.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map(v => v[1]);   // rows in the order of rising energy expenditure, as recorded in a test with increasing load
    const Xs = ord.map(i => X[i]), ys = ord.map(i => y[i]);
    const wstar = M.solve(gram(Xs), xty(Xs, ys)), loss = w => { let s = 0; for (let i = 0; i < n; i++) s += (M.dot(Xs[i], w) - ys[i]) ** 2; return s / n; };
    const grad = (w, idx) => { const gr = new Array(d + 1).fill(0); for (const i of idx) { const e = 2 * (M.dot(Xs[i], w) - ys[i]) / idx.length; for (let j = 0; j <= d; j++) gr[j] += e * Xs[i][j]; } return gr; };
    return { n, d, X: Xs, y: ys, wstar, lstar: loss(wstar), loss, grad };
  }
  const shuffled = (n, g) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(g.u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const batches = (order, B) => { const out = []; for (let i = 0; i < order.length; i += B) out.push(order.slice(i, i + B)); return out; };
  /* whole run, used for the comparison curves and the tests: loss on the full data after each epoch */
  function sgdRun(P, o) {
    const g = M.rng(o.seed || 1), B = o.batch || P.n; let w = new Array(P.d + 1).fill(0); const hist = [P.loss(w)];
    for (let e = 0; e < o.epochs; e++) {
      const order = o.shuffle === false ? Array.from({ length: P.n }, (_, i) => i) : shuffled(P.n, g);
      for (const idx of batches(order, B)) { const gr = P.grad(w, idx); w = w.map((v, j) => v - o.lr * gr[j]); }
      const L = P.loss(w); hist.push(Number.isFinite(L) ? L : Infinity); if (!Number.isFinite(L)) break;
    }
    return { w, hist };
  }

  /* ---------- 4. cost of a sinusoid fit as a function of its frequency (amplitudes and offset solved exactly) ---------- */
  function freqProblem(t, y, lo = 0.5, hi = 5, N = 1800) {
    const n = t.length;
    const fit = x => { const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
      for (let i = 0; i < n; i++) { const v = [1, Math.cos(2 * Math.PI * x * t[i]), Math.sin(2 * Math.PI * x * t[i])]; for (let p = 0; p < 3; p++) { b[p] += v[p] * y[i]; for (let q = 0; q < 3; q++) A[p][q] += v[p] * v[q]; } }
      return M.solve(A, b) || [mean(y), 0, 0]; };
    const cost = x => { const c = fit(x); let s = 0; for (let i = 0; i < n; i++) { const e = y[i] - c[0] - c[1] * Math.cos(2 * Math.PI * x * t[i]) - c[2] * Math.sin(2 * Math.PI * x * t[i]); s += e * e; } return s / n; };
    const xs = Array.from({ length: N + 1 }, (_, i) => lo + (hi - lo) * i / N), fs = xs.map(cost);
    /* every grid point rolls downhill to the bottom of its valley (a valley may end at a bound) */
    const sink = new Int32Array(N + 1);
    for (let i = 0; i <= N; i++) { let j = i; for (;;) { const l = j > 0 ? fs[j - 1] : Infinity, r = j < N ? fs[j + 1] : Infinity; if (l < fs[j] && l <= r) j--; else if (r < fs[j]) j++; else break; } sink[i] = j; }
    const mins = [...new Set(sink)].sort((a, b) => a - b).map(j => ({ j, x: xs[j], f: fs[j], share: 0, lo: Infinity, hi: -Infinity }));
    const by = new Map(mins.map(m => [m.j, m]));
    for (let i = 0; i <= N; i++) { const m = by.get(sink[i]); m.share += 1 / (N + 1); m.lo = Math.min(m.lo, xs[i]); m.hi = Math.max(m.hi, xs[i]); }
    const best = mins.reduce((a, b) => (b.f < a.f ? b : a));
    const local = x0 => by.get(sink[Math.max(0, Math.min(N, Math.round((x0 - lo) / (hi - lo) * N)))]);   // result of a local optimiser started at x0
    return { lo, hi, xs, fs, mins, best, local, fit, cost, n };
  }

  /* ---------- 5. logistic regression with an L2 penalty (Newton's method) and its evaluation ---------- */
  const sigmoid = z => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));   // never raises e to a large positive power
  function logistic(TR, cols, lam) {   // rows: [...features, label]; cost = mean cross-entropy + lam * ||w without intercept||^2
    const li = TR[0].length - 1, S = standardiser(TR.map(r => cols.map(k => r[k]))), X = R_ => S(R_.map(r => cols.map(k => r[k]))).map(r => [1, ...r]);
    const Xtr = X(TR), y = TR.map(r => r[li]), d = cols.length + 1, n = TR.length; let w = new Array(d).fill(0);
    for (let it = 0; it < 100; it++) {
      const H = Array.from({ length: d }, () => new Array(d).fill(0)), g = new Array(d).fill(0);
      for (let i = 0; i < n; i++) { const x = Xtr[i], p = sigmoid(M.dot(w, x)), q = p * (1 - p); for (let a = 0; a < d; a++) { g[a] += (p - y[i]) * x[a] / n; for (let b = 0; b < d; b++) H[a][b] += q * x[a] * x[b] / n; } }
      for (let a = 1; a < d; a++) { g[a] += 2 * lam * w[a]; H[a][a] += 2 * lam; }
      for (let a = 0; a < d; a++) H[a][a] += 1e-9;
      const s = M.solve(H, g.map(v => -v)); if (!s) break;
      const len = M.norm(s), cap = len > 5 ? 5 / len : 1; w = w.map((v, a) => v + cap * s[a]); if (len < 1e-9) break;
    }
    return { w, score: R_ => X(R_).map(x => M.dot(w, x)), prob: R_ => X(R_).map(x => sigmoid(M.dot(w, x))) };
  }
  function confusion(p, y, thr) { let tp = 0, fp = 0, fn = 0, tn = 0; for (let i = 0; i < p.length; i++) { const pos = p[i] >= thr; if (y[i]) pos ? tp++ : fn++; else pos ? fp++ : tn++; } return { tp, fp, fn, tn, tpr: tp / (tp + fn), fpr: fp / (fp + tn), acc: (tp + tn) / p.length, prec: tp + fp ? tp / (tp + fp) : NaN }; }
  function roc(p, y) {   // points (FPR, TPR) for the threshold moving from above 1 down to 0; ties are taken together
    const ord = p.map((v, i) => i).sort((a, b) => p[b] - p[a]), P = y.filter(Boolean).length, N = y.length - P, pts = [[0, 0]], thr = [Infinity]; let tp = 0, fp = 0;
    for (let k = 0; k < ord.length; k++) { y[ord[k]] ? tp++ : fp++; if (k + 1 === ord.length || p[ord[k + 1]] !== p[ord[k]]) { pts.push([fp / N, tp / P]); thr.push(p[ord[k]]); } }
    let auc = 0; for (let k = 1; k < pts.length; k++) auc += (pts[k][0] - pts[k - 1][0]) * (pts[k][1] + pts[k - 1][1]) / 2;
    return { pts, thr, auc };
  }

  return { mean, sdev, rmse, eigSym, HR, hrModel, hrData, hrFit, standardiser, ridge, kappa, gram, xty, EE2, ee2Data, EE12, ee12Data,
    sgdData, shuffled, batches, sgdRun, freqProblem, sigmoid, logistic, confusion, roc };
})();
