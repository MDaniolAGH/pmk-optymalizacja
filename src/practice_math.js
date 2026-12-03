/* =====================================================================
   Numerics for the page "Optymalizacja w praktyce" (no DOM): fit with parameter uncertainties,
   ridge regression, mini-batch SGD by epochs, multi-start on a multimodal cost, classifier evaluation.
   Measured data: ACTES (practice_data.js) and WISDM (ml_data.js).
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
  function hrData(g, T, sigma, tr = HR) {   // simulated record: one sample per second with independent Gaussian noise
    const t = [], y = [];
    for (let k = 0; k <= T; k++) { t.push(k); y.push(hrModel([tr.tau, tr.yinf], k, tr.y0) + sigma * g.n()); }
    return { t, y };
  }
  /* measured record: heart rate of every beat after the end of a graded exercise test (ACTES data), cut after T seconds */
  function recSlice(id, T = Infinity) { const r = ACTES.recovery[id], t = [], y = []; for (let i = 0; i < r.t.length && r.t[i] <= T; i++) { t.push(r.t[i]); y.push(r.hr[i]); } return { t, y, y0: r.y0, full: r.t[r.t.length - 1] }; }
  const lag1 = r => { const m = mean(r); let a = 0, b = 0; for (let i = 0; i < r.length; i++) { b += (r[i] - m) ** 2; if (i) a += (r[i] - m) * (r[i - 1] - m); } return a / b; };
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
    return { p, rss: cur.rss, s: Math.sqrt(s2), cov, se, rho: cov[0][1] / (se[0] * se[1]), iters: it, n, res: t.map((v, i) => p[1] + (y0 - p[1]) * Math.exp(-v / p[0]) - y[i]) };
  }

  /* ---------- 2. ridge regression ---------- */
  /* standardise the columns with the statistics of the training rows; the intercept is the training mean of y and is not penalised */
  function standardiser(X) { const d = X[0].length, mu = [], sd = []; for (let j = 0; j < d; j++) { const c = col(X, j); mu.push(mean(c)); sd.push(sdev(c)); } return R_ => R_.map(r => r.map((v, j) => (v - mu[j]) / sd[j])); }
  function ridge(G, b, lam) { return M.solve(G.map((r, i) => r.map((v, j) => (i === j ? v + lam : v))), b); }
  const kappa = (ev, lam) => (ev[ev.length - 1] + lam) / (ev[0] + lam);
  /* ---------- 3. mini-batch SGD by epochs: linear model, mean squared error ---------- */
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

  /* ---------- the same three tasks on measured data: graded exercise tests (ACTES), oxygen uptake in l/min ---------- */
  const person = id => ACTES.people.find(q => q.id === id);
  const rowsOf = id => { const b = ACTES.breaths[id], q = person(id); return b.t.map((t, i) => ({ id, t, hr: b.hr[i] / 10, p: b.p[i], w: q.w, h: q.h, y: b.v[i] / 1000 })); };
  /* two nearly collinear features of one athlete: heart rate and power */
  function pairProblem(rows, idx) {
    const R_ = idx ? idx.map(i => rows[i]) : rows, raw = R_.map(r => [r.hr, r.p]), y = R_.map(r => r.y), Z = standardiser(raw)(raw), ym = mean(y), yc = y.map(v => v - ym), G = gram(Z), b = xty(Z, yc);
    return { n: R_.length, G, b, ev: eigSym(G), yy: yc.reduce((a, v) => a + v * v, 0), r: G[0][1] / R_.length };
  }
  const sample = (n, k, g) => shuffled(n, g).slice(0, k);
  /* twelve features built from heart rate, power, time, body mass and height; athletes are split into three groups */
  const FEAT12 = ['tętno', 'moc', 'czas', 'masa ciała', 'wzrost', 'tętno²', 'moc²', 'tętno × moc', 'moc / masa', 'tętno × masa', 'moc × wzrost', 'tętno × czas'];
  const feat12 = r => [r.hr, r.p, r.t, r.w, r.h, r.hr * r.hr, r.p * r.p, r.hr * r.p, r.p / r.w, r.hr * r.w, r.p * r.h, r.hr * r.t];
  function vo2Split(seed, ntr) {
    const g = M.rng(seed), ids = shuffled(ACTES.people.length, g).map(i => ACTES.people[i].id), grp = k => ids.slice(6 * k, 6 * k + 6).flatMap(rowsOf);
    const pool = grp(0), tr = sample(pool.length, ntr, M.rng(seed + 100)).map(i => pool[i]), va = grp(1), te = grp(2);
    const S = standardiser(tr.map(feat12)), Zof = R_ => S(R_.map(feat12)), ym = mean(tr.map(r => r.y));
    const Ztr = Zof(tr), Zva = Zof(va), Zte = Zof(te), G = gram(Ztr), b = xty(Ztr, tr.map(r => r.y - ym)), ev = eigSym(G);
    const at = lam => { const w = ridge(G, b, lam), pr = Z => mv(Z, w).map(v => v + ym); return { w, norm: M.norm(w), tr: rmse(pr(Ztr), tr.map(r => r.y)), va: rmse(pr(Zva), va.map(r => r.y)), te: rmse(pr(Zte), te.map(r => r.y)), kappa: kappa(ev, lam) }; };
    return { ntr, ev, at, groups: [0, 1, 2].map(k => ids.slice(6 * k, 6 * k + 6)), sizes: [tr.length, va.length, te.length] };
  }
  /* all breaths of all athletes in the order of recording: athlete after athlete, each with rising load */
  function vo2Sgd() {
    const rows = ACTES.people.flatMap(q => rowsOf(q.id)), n = rows.length, raw = rows.map(r => [r.hr, r.p, r.t, r.w, r.h]), d = 5, Z = standardiser(raw)(raw), X = Z.map(r => [1, ...r]), y = rows.map(r => r.y);
    const wstar = M.solve(gram(X), xty(X, y)), loss = w => { let s = 0; for (let i = 0; i < n; i++) { let e = -y[i]; const x = X[i]; for (let j = 0; j <= d; j++) e += x[j] * w[j]; s += e * e; } return s / n; };
    const grad = (w, idx) => { const gr = new Array(d + 1).fill(0), m = idx.length; for (let k = 0; k < m; k++) { const x = X[idx[k]]; let e = -y[idx[k]]; for (let j = 0; j <= d; j++) e += x[j] * w[j]; e *= 2 / m; for (let j = 0; j <= d; j++) gr[j] += e * x[j]; } return gr; };
    return { n, d, X, y, who: rows.map(r => r.id), wstar, lstar: loss(wstar), loss, grad, names: ['tętno', 'moc', 'czas', 'masa ciała', 'wzrost'] };
  }

  /* ---------- 6. one quadratic valley and what follows from its shape (introduction to the practice page) ----------
     n measurements of two standardised features with correlation c, noise s, true weights o.w; cost ||Xw - y||^2 + lam ||w||^2.
     X^T X = n [[1, c], [c, 1]] has the curvatures n(1 - c) along the valley (direction (1, -1)) and n(1 + c) across it. */
  function valley(c, lam, o = {}) {
    const n = o.n || 100, s = o.s || 0.5, wt = o.w || [0.7, 0.3], x0 = o.x0 || [-0.3, 0.1], tol = o.tol || 0.01, q = Math.SQRT1_2;
    const raw = [n * (1 - c), n * (1 + c)], mu = [raw[0] + lam, raw[1] + lam], U = [[q, -q], [q, q]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1], comb = (a, b) => [a * U[0][0] + b * U[1][0], a * U[0][1] + b * U[1][1]];
    const wmin = comb(dot(wt, U[0]) * raw[0] / mu[0], dot(wt, U[1]) * raw[1] / mu[1]);        // minimum of the penalised cost for noise-free data
    const sd = [s * Math.sqrt(raw[0]) / mu[0], s * Math.sqrt(raw[1]) / mu[1]];                 // spread of the fitted weights along and across the valley
    const F = w => { const d = [w[0] - wt[0], w[1] - wt[1]], a = dot(d, U[0]), b = dot(d, U[1]); return raw[0] * a * a + raw[1] * b * b + lam * (w[0] * w[0] + w[1] * w[1]); };
    // gradient descent with the step 1/L (L: largest curvature): the error along each axis is multiplied by 1 - mu_i / mu_max
    const e0 = [x0[0] - wmin[0], x0[1] - wmin[1]]; let e = [dot(e0, U[0]), dot(e0, U[1])], steps = 0; const path = [x0.slice()];
    while (Math.hypot(e[0], e[1]) > tol && steps < 20000) { e = [e[0] * (1 - mu[0] / mu[1]), 0]; steps++; const p = comb(e[0], e[1]); path.push([wmin[0] + p[0], wmin[1] + p[1]]); }
    return { n, s, raw, mu, kappa: mu[1] / mu[0], wt, wmin, sd, U, F, path, steps, x0, bias: Math.hypot(wmin[0] - wt[0], wmin[1] - wt[1]) };
  }

  return { recSlice, lag1, rowsOf, pairProblem, sample, FEAT12, vo2Split, vo2Sgd, mean, sdev, rmse, eigSym, HR, hrModel, hrData, hrFit, standardiser, ridge, kappa, gram, xty,
    shuffled, batches, sgdRun, freqProblem, sigmoid, logistic, confusion, roc, valley };
})();
