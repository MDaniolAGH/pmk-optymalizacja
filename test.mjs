import { readFileSync } from 'node:fs';
const M = new Function(readFileSync(new URL('./src/math.js', import.meta.url), 'utf8') + '; return M;')();
const close = (a, b, tol, msg) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg}: ${a} vs ${b}`); };
// GD on bowl
let x = [-3, 4]; x = M.gdStep(M.F.bowl, x, 0.1); close(x[0], -2.5, 1e-12, 'gd x0'); close(x[1], 1.5, 1e-12, 'gd x1');
// momentum walkthrough numbers
let s = { x: [-3, 4], v: [0, 0] };
s = M.hbStep(M.F.bowl, s.x, s.v, 0.1, 0.5); s = M.hbStep(M.F.bowl, s.x, s.v, 0.1, 0.5);
close(s.x[0], -1.8, 1e-12, 'hb'); close(s.x[1], -1.0, 1e-12, 'hb');
// Zadanie 2: steps to cost < 1e-6
const stepsTo = (fn, a, b) => { let x = [5, 5], v = [0, 0]; for (let k = 0; k <= 5000; k++) { if (fn.f(x) < 1e-6) return k; ({ x, v } = M.hbStep(fn, x, v, a, b)); } return -1; };
console.log('valley steps: momentum', stepsTo(M.F.valley, 0.0198, 0.669), 'GD', stepsTo(M.F.valley, 0.0198, 0));
console.log('valley optimal HB (a=4/121,b=(9/11)^2):', stepsTo(M.F.valley, 4 / 121, (9 / 11) ** 2), ' b=0.9:', stepsTo(M.F.valley, 0.0198, 0.9), ' b=0.99:', stepsTo(M.F.valley, 0.0198, 0.99));
// bowl steps for several alpha
for (const a of [0.05, 0.1, 0.3, 1 / 3, 0.38, 0.39, 0.4, 0.45]) { let x = [-3, 4], k = 0; while (M.F.bowl.f(x) >= 1e-6 && k < 3000 && M.finite(x) && Math.abs(x[1]) < 1e8) { x = M.gdStep(M.F.bowl, x, a); k++; } console.log('bowl alpha', a.toFixed(3), 'steps', k, 'f', M.F.bowl.f(x).toExponential(2)); }
// armijo intro example
const ar = M.armijo(M.F.valley, [5, 5], 1e-4, 0.5); console.log('armijo alpha', ar.a, 'trials', ar.trials.length, 'f', ar.f0, '->', M.F.valley.f(ar.x));
// newton cosh
{ let x = [4, 3]; const e = []; for (let k = 0; k < 8; k++) { x = M.newtonStep(M.F.cosh, x).x; e.push((M.F.cosh.f(x) - 2).toExponential(2)); } console.log('newton cosh', x, e.join(' ')); }
// twin stationary
console.log('twin', M.F.twin.stat.map(s => s.x[0].toFixed(5) + ' f=' + M.F.twin.f(s.x).toFixed(4)).join(' | '));
// newton 1d
{ let x = 1; const o = []; for (let k = 0; k < 6; k++) { x = M.newton1(M.G.sqrt2, x); o.push(Math.abs(x - Math.SQRT2).toExponential(2)); } console.log('sqrt2 errs', o.join(' ')); }
{ let x = 1.5; const o = []; for (let k = 0; k < 5; k++) { x = M.newton1(M.G.atan, x); o.push(x.toFixed(3)); } console.log('atan from 1.5', o.join(' ')); }
// MM Gauss-Newton
{ const P = M.mm(); let th = [150, 0.1]; const cs = [P.cost(th)]; for (let k = 0; k < 10; k++) { th = M.gnStep(P, th).th; cs.push(P.cost(th)); } console.log('MM', th, cs.map(c => c.toFixed(4)).join(' '));
  close(th[0], 214.686795, 1e-4, 'Vmax'); close(th[1], 0.0671951947, 1e-7, 'Km');
  const st = M.gnStep(P, [150, 0.1]); console.log('JtJ', st.A, 'b', st.b, 'p', st.p, 'cond', (() => { const e = M.eig2(st.A); return e[1] / e[0]; })());
  for (const t0 of [[100, 0.3], [300, 0.4], [50, 0.02], [350, 0.01], [100, 0.6], [250, 1.0], [80, 0.35]]) { let t = t0, ok = true, k = 0; for (; k < 30; k++) { const n = M.gnStep(P, t).th; if (!n || !M.finite(n) || Math.abs(n[0]) > 1e6) { ok = false; break; } t = n; } console.log('  start', t0, ok ? 'ok ' + t.map(v => v.toFixed(4)) : 'FAIL at ' + k, ' LM(1):', (() => { let t = t0; for (let k = 0; k < 60; k++) { const n = M.gnStep(P, t, 1).th; if (!n) return 'fail'; t = n; } return t.map(v => v.toFixed(4)); })()); }
}
// PK: jacobian vs finite differences, three methods
{ const P = M.pk(1); const th = M.PK_START; const J = P.jac(th); const g = M.numgrad(P.cost, th, 1e-6); const ga = P.grad(th); ga.forEach((v, i) => close(v, g[i], 1e-5 * Math.max(1, Math.abs(v)), 'pk grad'));
  const r = M.pkRuns(P, th); const e = r.gn.th.map(Math.exp);
  console.log('PK1 GN', e, 'cost', r.gn.fs.at(-1), 't1/2', Math.log(2) / e[1], 'iters', r.gn.fs.length - 1);
  console.log('   newton cost', r.newton.fs.at(-1), 'gd cost', r.gd.fs.at(-1), 'D', P.D);
  console.log('   GN costs', r.gn.fs.slice(0, 12).map(v => v.toFixed(4)).join(' '));
  console.log('   NT costs', r.newton.fs.slice(0, 26).map(v => v.toFixed(3)).join(' '));
  for (let sbj = 1; sbj <= 12; sbj++) { const P = M.pk(sbj), r = M.pkRuns(P, th, { nGD: 3000 }); const e = r.gn.th.map(Math.exp); console.log('   subj', sbj, 'GN', e.map(v => v.toFixed(4)).join(' '), 'cost', r.gn.fs.at(-1).toFixed(4), 'n', r.gn.fs.length - 1, '| NT', r.newton.fs.at(-1).toFixed(4), 'n', r.newton.fs.length - 1, '| GD', r.gd.fs.at(-1).toFixed(4), 't½', (Math.log(2) / e[1]).toFixed(2)); }
}
console.log('OK');
// ---------- page "Optymalizacja w praktyce" (practice_math.js)
{
  const src = f => readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
  const { PM, WISDM } = new Function(src('math.js') + '\n' + src('ml_data.js') + '\n' + src('practice_math.js') + '; return { PM, WISDM };')();
  // fit with uncertainties: reference values from scipy.optimize.curve_fit for the same data (seed 7, 300 s, sigma 3)
  { const d = PM.hrData(M.rng(7), 300, 3), F = PM.hrFit(d.t, d.y);
    close(F.p[0], 70.08411127, 1e-4, 'curve_fit tau'); close(F.p[1], 103.97910738, 1e-4, 'curve_fit yinf');
    close(F.cov[0][0], 1.63736072, 1e-4, 'pcov 00'); close(F.cov[0][1], -0.38263825, 1e-4, 'pcov 01'); close(F.cov[1][1], 0.13577644, 1e-4, 'pcov 11');
    let hit = 0; const g = M.rng(11); for (let k = 0; k < 400; k++) { const e = PM.hrData(g, 300, 3), f = PM.hrFit(e.t, e.y); if (Math.abs(f.p[0] - 70) <= f.se[0]) hit++; }
    console.log('fit: tau', F.p[0].toFixed(3), '+-', F.se[0].toFixed(3), 'coverage of +-1 sigma in 400 repeats', hit / 400); if (hit / 400 < 0.6 || hit / 400 > 0.76) throw new Error('coverage'); }
  // ridge: reference values from numpy for the same data (seed 3, 40 samples)
  { const D = PM.ee2Data(M.rng(3), 40), w0 = PM.ridge(D.G, D.b, 0), w10 = PM.ridge(D.G, D.b, 10);
    close(w0[0], 2.72341601, 1e-6, 'ridge 0'); close(w0[1], -0.20657676, 1e-6, 'ridge 0'); close(w10[0], 1.32457762, 1e-6, 'ridge 10'); close(w10[1], 0.90735664, 1e-6, 'ridge 10');
    close(PM.kappa(D.ev, 0), 47.181120331964586, 1e-6, 'cond 0'); close(PM.kappa(D.ev, 10), 7.576034092462132, 1e-8, 'cond 10');
    const e = PM.eigSym([[2, 1, 0], [1, 2, 1], [0, 1, 2]]); close(e[0], 2 - Math.SQRT2, 1e-12, 'eig'); close(e[2], 2 + Math.SQRT2, 1e-12, 'eig');
    const P = PM.ee12Data(1, 40), a = P.at(1e-3), b = P.at(13.3); console.log('ridge 12 features: validation RMSE', a.va.toFixed(3), '->', b.va.toFixed(3), 'kappa', a.kappa.toFixed(1), '->', b.kappa.toFixed(1)); if (!(b.va < a.va && b.kappa < a.kappa && b.norm < a.norm)) throw new Error('ridge path'); }
  // SGD by epochs: full batch converges to the normal-equation solution, small batches leave a noise floor
  { const P = PM.sgdData(5), full = PM.sgdRun(P, { batch: 0, lr: 0.2, epochs: 40 }), b1 = PM.sgdRun(P, { batch: 1, lr: 0.05, epochs: 40, seed: 41 }), b16 = PM.sgdRun(P, { batch: 16, lr: 0.05, epochs: 40, seed: 41 });
    close(full.hist[40], P.lstar, 1e-9, 'full batch'); full.w.forEach((v, i) => close(v, P.wstar[i], 1e-6, 'full batch w'));
    const tail = h => h.slice(-15).reduce((s, v) => s + v - P.lstar, 0) / 15; console.log('sgd: noise floor B=1', tail(b1.hist).toExponential(2), 'B=16', tail(b16.hist).toExponential(2));
    if (!(tail(b1.hist) > 10 * tail(b16.hist) && tail(b16.hist) > 1e-5)) throw new Error('noise floor');
    const o = PM.shuffled(400, M.rng(1)); if (new Set(o).size !== 400 || PM.batches(o, 16).length !== 25) throw new Error('epoch'); }
  // multi-start: reference minimum from scipy (L-BFGS-B from 40 starts) for the jogging window of 5 s
  { const w = WISDM.demo[0].jog.filter(r => r[0] < 5), P = PM.freqProblem(w.map(r => r[0]), w.map(r => Math.hypot(r[1], r[2], r[3])));
    close(P.best.x, 2.569270492843562, 2e-3, 'global minimum'); close(P.best.f, 0.20632394647443283, 1e-4, 'global cost');
    if (P.local(2.6) !== P.best || P.local(1.6) === P.best) throw new Error('basins'); close(P.mins.reduce((s, m) => s + m.share, 0), 1, 1e-9, 'shares');
    console.log('multi-start: minima', P.mins.length, 'global basin share', P.best.share.toFixed(3)); }
  // classifier: AUC equals the value of sklearn.metrics.roc_auc_score for the same scores
  { const yt = WISDM.test.map(r => r[4]), m = PM.logistic(WISDM.train, [0, 1, 2, 3], 0.01), p = m.prob(WISDM.test), r = PM.roc(p, yt), c = PM.confusion(p, yt, 0.5);
    close(r.auc, 0.9933786150625827, 1e-9, 'auc'); if (c.tp + c.fn !== 153 || c.fp + c.tn !== 153) throw new Error('confusion');
    close(PM.sigmoid(-800), 0, 0, 'sigmoid'); close(PM.sigmoid(800), 1, 0, 'sigmoid'); close(PM.sigmoid(0.3), 1 / (1 + Math.exp(-0.3)), 1e-15, 'sigmoid');
    console.log('classifier: AUC', r.auc.toFixed(4), 'weights', m.w.map(v => v.toFixed(2)).join(' ')); }
}
console.log('OK practice');
