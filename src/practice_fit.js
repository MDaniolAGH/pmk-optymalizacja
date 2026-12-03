/* =====================================================================
   Page "Optymalizacja w praktyce", part 1: ready-made solvers and the uncertainty of fitted parameters.
   Measured data: heart rate after a graded exercise test (ACTES, see practice_data.js). A simulated record
   with known parameters is kept as a check of what the reported uncertainty means.
   ===================================================================== */
function PrFit() {
  const SIM = { tau: 70, yinf: 110, y0: 172 }, NREP = 200, P0 = [80, 100], TSIM = 220;
  const S = { src: '16', T: 0, end: true, speed: 10, sigma: 3, seed: 1, d: null, F: null, reps: null, cov: null, probe: null, view: null, zoom: 'all', fits: [], track: [] };   // T: observation time [s]; end: the slider is at the end of the record
  const sim = () => S.src === 'sim', bad = F => F.p[0] >= 4999 || F.se[0] > F.p[0];
  const FITS = {}, TMIN = 20, TSTEP = 4;
  const fitOf = (id, T) => FITS[id + '|' + T] || (FITS[id + '|' + T] = (() => { const d = PM.recSlice(id, T); return PM.hrFit(d.t, d.y, P0, d.y0); })());
  /* the record being observed: a measured one, or the simulated one for the current seed and noise */
  const REC = {}, recKey = () => (sim() ? `sim|${S.seed}|${S.sigma}` : S.src);
  const record = () => REC[recKey()] || (REC[recKey()] = sim() ? Object.assign(PM.hrData(M.rng(1000 + S.seed), TSIM, S.sigma, SIM), { y0: SIM.y0, full: TSIM }) : (r => ({ t: r.t, y: r.y, y0: r.y0, full: r.full }))(PM.recSlice(+S.src)));
  const fullT = () => Math.ceil(record().full);
  const sliceAt = T => { const r = record(), t = [], y = []; for (let i = 0; i < r.t.length && r.t[i] <= T; i++) { t.push(r.t[i]); y.push(r.y[i]); } return { t, y, y0: r.y0 }; };
  const FT = {}, fitAt = T => { const k = recKey() + '|' + T; return FT[k] || (FT[k] = (() => { const d = sliceAt(T); return PM.hrFit(d.t, d.y, P0, d.y0); })()); };
  /* reference fits (whole record, 2 minutes, 1 minute): the common axis range covers them */
  const refs = () => [fullT(), 120, 60].filter((T, i) => i === 0 || T < fullT()).map(T => ({ T, F: fitAt(T) }));
  /* estimates for a growing observation time: the path drawn on the parameter plot */
  const TRK = {}, track = () => TRK[recKey()] || (TRK[recKey()] = (() => { const out = []; for (let T = TMIN; T < fullT(); T += TSTEP) out.push({ T, F: fitAt(T) }); out.push({ T: fullT(), F: fitAt(fullT()) }); return out; })());
  /* shortest observation of athlete 16 from which the uncertainty of tau stays within 5 s (goal of the challenge) */
  let TG = 0; const goalT = () => { if (!TG) { const full = Math.ceil(PM.recSlice(16).full); TG = full; for (let T = full; T >= TMIN; T--) { const d = PM.recSlice(16, T), F = PM.hrFit(d.t, d.y, P0, d.y0); if (bad(F) || F.se[0] > 5) break; TG = T; } } return TG; };
  function commonView(fits) {
    const ok = fits.map(f => f.F).filter(F => !bad(F)); if (!ok.length) return [0, 800, -260, 200];
    const pts = sim() ? [[SIM.tau, SIM.yinf, 0, 0]] : []; ok.forEach(F => pts.push([F.p[0], F.p[1], 2.6 * F.se[0], 2.6 * F.se[1]]));
    let x0 = Math.min(...pts.map(p => p[0] - p[2])), x1 = Math.max(...pts.map(p => p[0] + p[2])), y0 = Math.min(...pts.map(p => p[1] - p[3])), y1 = Math.max(...pts.map(p => p[1] + p[3]));
    const mx = Math.max(4, 0.06 * (x1 - x0)), my = Math.max(2, 0.06 * (y1 - y0));
    return [Math.max(0, x0 - mx), x1 + mx, y0 - my, y1 + my];
  }
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-fit';
  prHead(root, 1, prPart('niepewnosc').title); prLinks(root, 'niepewnosc');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Gdy sportowiec kończy test wysiłkowy na cykloergometrze i przestaje pedałować, aparatura nadal rejestruje jego tętno. To, jak szybko tętno wraca do wartości spoczynkowych, jest ważną miarą wydolności. W Laboratorium 7 opisaliśmy taki spadek modelem wykładniczym $\hat{y}(t)=y_{\infty}+(y_0-y_{\infty})\,e^{-t/\tau}$ ze stałą czasową $\tau$, jednak tam pracowaliśmy na danych syntetycznych. Teraz dopasujemy tę samą krzywą do rzeczywistych zapisów.

**Pytanie.** Załóżmy, że dla jednego zawodnika otrzymujemy $\tau=70$ s, a dla drugiego $92$ s. Czy pierwszy z nich rzeczywiście regeneruje się szybciej, czy taka różnica mogła wyniknąć z samego szumu pomiarowego? Każdy rzeczywisty pomiar jest obarczony błędem, więc gdybyśmy powtórzyli badanie, dostalibyśmy nieco inne liczby. Aby wyciągać wnioski, potrzebujemy miary tego rozrzutu, czyli niepewności oszacowania.

**Narzędzie.** W praktyce rzadko piszemy optymalizator od zera — znacznie bezpieczniej jest skorzystać ze sprawdzonych solverów bibliotecznych z modułu <code>scipy.optimize</code>. Funkcja <code>curve_fit</code> dopasowuje krzywą $y\approx\text{model}(t,\theta)$ i zwraca nam od razu dwie rzeczy: wektor oszacowanych parametrów $\hat{\theta}$ (<code>popt</code>, tutaj $\tau$ i $y_{\infty}$) oraz ich macierz kowariancji (covariance matrix) $\Sigma$ (<code>pcov</code>):

$$\Sigma\approx\hat\sigma^2\,(J^{\mathsf{T}}J)^{-1},\qquad \hat\sigma^2=\frac{1}{n-2}\sum_i r_i^2$$

Macierz $J$ to dobrze nam znany jakobian wektora reszt w punkcie minimum — dokładnie ten sam, z którego korzystaliśmy w metodzie Gaussa–Newtona — a $\hat\sigma$ szacuje odchylenie standardowe szumu na podstawie reszt. W mianowniku odejmujemy $2$, ponieważ dopasowujemy dwa parametry. Dla modelu nieliniowego wzór ten jest przybliżeniem wynikającym z lokalnej linearyzacji modelu wokół minimum (dla modeli liniowych w parametrach jest ścisły).

**Niepewność.** Jeśli wyciągniemy pierwiastek z elementu na głównej przekątnej macierzy kowariancji, dostaniemy niepewność danego parametru, nazywaną błędem standardowym (standard error): $\sigma_{\theta_j}=\sqrt{\Sigma_{jj}}$. W naszym przykładzie mamy więc $\sigma_{\tau}=\sqrt{\Sigma_{00}}$ oraz $\sigma_{y}=\sqrt{\Sigma_{11}}$, a wynik podajemy zawsze razem z niepewnością, czyli w postaci $\tau\pm\sigma_{\tau}$.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Trzy gotowe solvery z modułu <code>scipy.optimize</code></h3>
      <div class="tblw"><table class="tbl pr-tools"><thead><tr><th>Funkcja</th><th>Co podajesz</th><th>Co otrzymujesz</th></tr></thead><tbody>
        <tr><td><code>minimize</code></td><td>dowolną funkcję kosztu <code>f</code> zwracającą skalar oraz punkt startowy <code>x0</code></td><td>punkt minimum i wartość funkcji kosztu</td></tr>
        <tr><td><code>least_squares</code></td><td>funkcję <code>r</code> zwracającą wektor reszt oraz punkt startowy <code>x0</code></td><td>parametry, wektor reszt i jakobian</td></tr>
        <tr><td><code>curve_fit</code></td><td>funkcję modelu, dane <code>t</code>, <code>y</code> oraz punkt startowy <code>p0</code></td><td>parametry <code>popt</code> i macierz kowariancji <code>pcov</code></td></tr></tbody></table></div>
      <p class="note">Wewnętrznie funkcje te korzystają z dopracowanych wersji metod, które poznaliśmy na Laboratorium 7. <code>minimize</code> używa domyślnie metody quasi-newtonowskiej (BFGS, a przy ograniczeniach pudełkowych L-BFGS-B), przybliżając hesjan na podstawie kolejnych gradientów. Pozostałe dwie funkcje rozwiązują zadanie najmniejszych kwadratów za pomocą odmian metody Gaussa–Newtona z tłumieniem (temat 6), czyli metody Levenberga–Marquardta albo metody obszaru zaufania (trust region).</p>
      ${prSource('Zapisy tętna 6 z 18 młodych sportowców: kolejne uderzenia serca od chwili zakończenia wysiłku.', 'Odrzucono pojedyncze błędne pomiary odstępu między uderzeniami.')}</div>`;

  // ---------- the experiment
  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const who = Chips({ label: 'Zapis tętna', aria: 'zapis tętna', value: '16', options: [...ACTES.order.map(id => ({ v: String(id), label: 'nr ' + id })), { v: 'sim', label: 'symulacja' }] });
  const tS = Slider({ label: 'Czas obserwacji [s]', aria: 'czas obserwacji w sekundach', min: TMIN, max: 300, step: 1, value: 300 });
  const bPlay = Btn('▶ Odtwórz napływ danych', '', () => { if (!runner.on && S.T >= fullT()) { S.T = TMIN; S.end = false; S.reps = null; S.cov = null; measure('T'); } runner.toggle(); });
  const spC = Chips({ label: 'Tempo odtwarzania', aria: 'tempo odtwarzania', value: 10, options: [{ v: 1, label: '×1' }, { v: 10, label: '×10' }, { v: 40, label: '×40' }] });
  const zoomC = Chips({ label: 'Zakres osi wykresu parametrów', aria: 'zakres osi wykresu parametrów', value: 'all', options: [{ v: 'all', label: 'wspólny' }, { v: 'fit', label: 'dopasowany do elipsy' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Pomiar</h3>'; c1.append(who.el, tS.el, bPlay, spC.el, zoomC.el);
  c1.append(el('small', 'fix3', 'Numery odpowiadają zawodnikom ze zbioru danych, a pełne zapisy trwają od 3 do 5 minut. Suwak ustawia, ile sekund zapisu jest już dostępne; tempo ×1 odtwarza napływ danych w czasie rzeczywistym. Symulacja odtwarza warunki pomiaru zawodnika nr 16 przy znanych wartościach rzeczywistych: 70 s i 110 ud./min.'));
  const sS = Slider({ label: R`Szum w symulacji $\sigma$ [ud./min]`, aria: 'odchylenie standardowe szumu w symulacji', min: 1, max: 6, step: 0.5, value: 3 });
  const bNew = Btn('Nowy pomiar', 'pri', () => { S.seed++; measure(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; S.cov = null; measure(true); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Sprawdzenie w symulacji</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(sS.el, row);
  c2.append(el('small', 'fix3', 'Rzeczywistego badania nie powtórzymy w identycznych warunkach, ale w symulacji możemy to zrobić dowolnie wiele razy. Zobaczysz w ten sposób rzeczywisty rozrzut wyników, który powinna przewidywać niepewność wyznaczona z pojedynczego dopasowania.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pD = new Plot({ xlabel: R`t\ [\text{s}]`, ylabel: R`y\ [\text{ud./min}]`, aria: 'Tętno po zakończeniu wysiłku i dopasowana krzywa' });
  const pP = new Plot({ xlabel: R`\tau\ [\text{s}]`, ylabel: R`y_{\infty}\ [\text{ud./min}]`, aria: 'Oszacowania parametrów na płaszczyźnie: stała czasowa i poziom końcowy' });
  const pR = new Plot({ ratio: '1 / 0.2', xlabel: R`t\ [\text{s}]`, ylabel: 'r_i', aria: 'Reszty dopasowania w funkcji czasu' });
  const dCard = plotCard('Dane i dopasowana krzywa <small>kliknij, aby ustawić czas obserwacji</small>', pD, legend([['dot', C.black, 'pomiary już zarejestrowane (użyte do dopasowania)'], ['dot', C.ghost, 'pomiary, które dopiero napłyną'], ['line', C.green, R`dopasowany model $\hat{y}(t)$`], ['dash', C.red, 'krzywa dla wskazanych parametrów'], ['line', C.ghost, 'krzywe z powtórzeń symulacji']]));
  dCard.append(el('p', 'note', 'Gdy ograniczysz dopasowanie do początkowego fragmentu zapisu, krzywą rysujemy także poza nim — od razu widać, czy model potrafi przewidzieć dalszy spadek tętna.'));
  const pCard = plotCard('Oszacowania parametrów <small>kliknij, aby zobaczyć krzywą dla wskazanej pary</small>', pP,
    legend([['dot', C.green, 'wynik dopasowania'], ['line', C.green, R`elipsa niepewności $1\sigma$`], ['dash', C.green, R`elipsa $2\sigma$`], ['line', C.ink3, R`droga oszacowania i wynik z całego zapisu`], ['ring', C.red, 'wskazane parametry'], ['dot', C.ink3, 'powtórzenia symulacji'], ['star', C.black, 'wartości rzeczywiste (symulacja)']]));
  pCard.append(el('p', 'note', 'Elipsy 1σ i 2σ obliczyliśmy z macierzy kowariancji tego jednego dopasowania (w 2D obejmują one odpowiednio ok. 39% i 86% powtórzeń), a krzyż pokazuje jednowymiarowe przedziały ±1σ dla każdego parametru z osobna — odpowiadają one rzutom elipsy 1σ na osie. Przy wspólnym zakresie osie nie zmieniają się, gdy przesuwasz suwak czasu obserwacji, więc widać, jak elipsa kurczy się i przesuwa w miarę napływania danych. Szara linia to droga oszacowania przy rosnącym czasie obserwacji, a szara elipsa to wynik z całego zapisu. Zakres dopasowany powiększa bieżącą elipsę.'));
  const plots = el('div', 'plots'); plots.append(dCard, pCard);
  const rCard = plotCard(R`Reszty $r_i$ <small>różnica między modelem a pomiarem</small>`, pR);
  rCard.append(el('p', 'note', 'Dla niezależnych błędów pomiarowych reszty rozkładałyby się losowo wokół zera. Długie serie dodatnich lub ujemnych reszt świadczą o korelacji sąsiednich błędów albo niedopasowaniu postaci modelu.'));
  const stats = Stats([['tau', R`Stała czasowa $\tau\pm\sigma_{\tau}$`, 'perr'], ['yinf', R`Poziom końcowy $y_{\infty}\pm\sigma_{y}$`, 'perr'], ['rho', R`Korelacja oszacowań $\rho$`, 'corr'], ['s', R`Odchylenie std. reszt $\hat\sigma$`, 'sigma'], ['l1', 'Autokorelacja sąsiednich reszt', null], ['c', 'Pokrycie ±1σ | ±2σ dla τ (symulacja)', null]]);
  const chal = Challenge('praktyka-niepewnosc', R`Trener chce skrócić czas rejestracji po wysiłku. Ustaw suwakiem najkrótszy czas obserwacji zawodnika nr 16, przy którym niepewność stałej czasowej nie przekracza $5$ s (wystarczy dokładność do $5$ s). Następnie sprawdź, jaki wynik daje taki sam czas obserwacji u zawodnika nr 12.`);
  const res = el('section', 'card pr-res');
  main.append(status, plots, rCard, stats.el, chal.el, res); lab.append(side, main);

  /* fresh: true after a new record is selected, 'T' after the observation time changes, falsy for a new simulated measurement */
  function measure(fresh) {
    const max = fullT(); if (S.end || !S.T || S.T > max) S.T = max; S.T = Math.max(TMIN, Math.round(S.T)); S.end = S.T >= max;
    tS.setRange(TMIN, max, 1, S.T);
    S.all = record(); S.d = sliceAt(S.T); S.F = fitAt(S.T); S.probe = null; S.fits = refs(); S.track = track();
    if (fresh === true || !S.view || (fresh === 'T' && S.zoom === 'fit')) {   // the common range does not move with the observation time, so the ellipse visibly shrinks as data arrive
      const F = S.F, c = sim() ? [SIM.tau, SIM.yinf] : F.p, h0 = Math.min(400, Math.max(4, 4.5 * F.se[0])), h1 = Math.min(160, Math.max(2, 4.5 * F.se[1]));
      S.view = S.zoom === 'all' ? commonView(S.fits) : bad(F) ? [0, 800, -260, 200] : [Math.max(0, c[0] - h0), c[0] + h0, c[1] - h1, c[1] + h1];
    }
    const F = S.F, part = S.end ? 'cały zapis' : `pierwsze ${S.T} s zapisu`;
    status.className = 'status' + (bad(F) || F.p[1] < 30 ? ' bad' : '');
    status.textContent = bad(F) ? `Czas obserwacji ${S.T} s: nie udało się uzyskać wiarygodnego dopasowania. Dostępny fragment kończy się, zanim tętno zacznie się wypłaszczać, więc dane nie wyznaczają ani stałej czasowej, ani poziomu końcowego.`
      : F.p[1] < 30 ? `Optymalizator zwrócił wynik, lecz poziom końcowy ${num(F.p[1], 3)} ud./min nie ma sensu fizjologicznego. Otrzymane parametry trzeba zawsze zweryfikować przed ich przyjęciem.`
      : sim() ? `Symulowany pomiar, ${part}. Niepewności wyznaczono z macierzy kowariancji tego pojedynczego dopasowania.` : `Zapis zawodnika nr ${S.src}, ${part}: ${plN(S.d.t.length, 'uderzenie', 'uderzenia', 'uderzeń')} serca. Niepewności wyznaczono z macierzy kowariancji tego dopasowania.`;
    draw();
  }
  /* the axes are widened so that the cloud of repeated fits is not cut off (1st to 99th percentile of each parameter) */
  function viewWithReps() {
    const ok = (S.reps || []).filter(F => !bad(F)); if (ok.length < 10) return;
    const qt = (a, f) => { const v = a.slice().sort((x, y) => x - y); return v[Math.round(f * (v.length - 1))]; }, tx = ok.map(F => F.p[0]), ty = ok.map(F => F.p[1]);
    const x0 = Math.min(S.view[0], qt(tx, 0.01)), x1 = Math.max(S.view[1], qt(tx, 0.99)), y0 = Math.min(S.view[2], qt(ty, 0.01)), y1 = Math.max(S.view[3], qt(ty, 0.99));
    if (x0 === S.view[0] && x1 === S.view[1] && y0 === S.view[2] && y1 === S.view[3]) return;
    const mx = 0.04 * (x1 - x0), my = 0.04 * (y1 - y0); S.view = [Math.max(0, x0 - mx), x1 + mx, y0 - my, y1 + my];
  }
  function repeat() {
    if (!sim()) return;
    const g = M.rng(7000 + S.seed); S.reps = [];
    for (let k = 0; k < NREP; k++) { const d = PM.hrData(g, S.T, S.sigma, SIM); S.reps.push(PM.hrFit(d.t, d.y, P0, SIM.y0)); }
    const hit = k => S.reps.filter(F => Math.abs(F.p[0] - SIM.tau) <= k * F.se[0]).length / NREP; S.cov = [hit(1), hit(2)]; viewWithReps();
    status.className = 'status'; status.textContent = `Symulowany pomiar powtórzono ${NREP} razy przy niezależnych realizacjach szumu. Odchylenie standardowe stałej czasowej w powtórzeniach wynosi ${num(PM.sdev(S.reps.map(F => F.p[0])), 3)} s, a niepewność wyznaczona z jednego pomiaru: ${num(S.F.se[0], 3)} s.`;
    draw();
  }
  const ellipse = (F, k) => { const l11 = Math.sqrt(F.cov[0][0]), l21 = F.cov[0][1] / l11, l22 = Math.sqrt(Math.max(0, F.cov[1][1] - l21 * l21)); return Array.from({ length: 73 }, (_, i) => { const a = i * Math.PI / 36; return [F.p[0] + k * l11 * Math.cos(a), F.p[1] + k * (l21 * Math.cos(a) + l22 * Math.sin(a))]; }); };
  const pm = (v, s, u) => (bad(S.F) ? { t: 'nie do wyznaczenia', c: 'bad' } : `${num(v, 4)} ± ${num(s, 2)}${u}`);
  function draw() {
    const F = S.F, y0 = S.d.y0, pts = S.d.t.map((t, i) => [t, S.d.y[i]]), all = S.all.t.map((t, i) => [t, S.all.y[i]]);
    pD.setView(0, 310, 80, 200);
    pD.draw = q => {
      if (S.reps) S.reps.slice(0, 40).forEach(r => q.fn(t => PM.hrModel(r.p, t, y0), { color: C.ghost, width: 1, alpha: 0.55, n: 60 }));
      q.dots(all, { color: C.ghost, r: 1.8, alpha: 0.36 });   // the whole record, very light: a measurement turns black once the observation time has passed it
      q.dots(pts, { color: C.black, r: 1.9, alpha: 0.7 });
      if (!S.end) q.vline(S.T, { dash: [5, 4], color: C.ink2, width: 1.4 });
      if (S.probe) q.fn(t => PM.hrModel(S.probe, t, y0), { color: C.red, width: 2, dash: [6, 4], n: 200 });
      q.fn(t => PM.hrModel(F.p, t, y0), { color: C.green, width: 2.8, n: 200 });
    };
    pD.render();
    pP.setView(...S.view);
    pP.draw = q => {
      if (S.reps) q.dots(S.reps.map(r => r.p), { color: C.ink3, r: 2.2, alpha: 0.5 });
      else {   // the path of the estimate as the observation grows, and the result from the whole record
        let seg = []; const flush = () => { if (seg.length > 1) q.path(seg, { color: C.ink3, width: 1.2 }); seg = []; };
        S.track.forEach(f => { if (bad(f.F)) flush(); else seg.push(f.F.p); }); flush();
        const W = S.track[S.track.length - 1].F; if (!S.end && !bad(W)) { q.path(ellipse(W, 1), { color: C.ink3, width: 1.4 }); q.dots([W.p], { color: C.ink3, r: 2.6 }); }
      }
      if (!bad(F)) { q.path(ellipse(F, 2), { color: C.green, width: 1.6, dash: [6, 4] }); q.path(ellipse(F, 1), { color: C.green, width: 2.4 });
        q.seg(F.p[0] - F.se[0], F.p[1], F.p[0] + F.se[0], F.p[1], { color: C.green, width: 1.4 }); q.seg(F.p[0], F.p[1] - F.se[1], F.p[0], F.p[1] + F.se[1], { color: C.green, width: 1.4 }); }
      if (sim()) q.star(SIM.tau, SIM.yinf);
      if (bad(F)) {   // nothing to draw for this length of the record: say so on the plot instead of leaving it unchanged
        const cx = (q.v[0] + q.v[1]) / 2, top = q.v[3] - 0.1 * (q.v[3] - q.v[2]), step = 0.085 * (q.v[3] - q.v[2]);
        q.label(cx, top, [['Przy tak krótkiej obserwacji', 'b']], { align: 'center', size: 15, color: C.red });
        q.label(cx, top - step, [['parametrów nie da się wyznaczyć:', 'b']], { align: 'center', size: 15, color: C.red });
        q.label(cx, top - 2 * step, [['elipsa niepewności nie istnieje.', 'b']], { align: 'center', size: 15, color: C.red });
      } else q.dots([F.p], { color: C.green, r: 4, stroke: '#fff', lw: 1.2 });
      if (S.probe) q.dots([S.probe], { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 });
    };
    pP.render();
    pR.setView(0, 310, -16, 16);
    pR.draw = q => { q.hline(0, { color: C.ink3 }); q.path(S.d.t.map((t, i) => [t, F.res[i]]), { color: C.red, width: 1.3 }); };
    pR.render();
    stats.set({ tau: pm(F.p[0], F.se[0], ' s'), yinf: pm(F.p[1], F.se[1], ' ud./min'), rho: num(F.rho, 3), s: num(F.s, 3) + ' ud./min', l1: num(PM.lag1(F.res), 2), c: S.cov ? `${pct(S.cov[0])} | ${pct(S.cov[1])}` : '—' });
    res.innerHTML = `<h3 class="card-h">To samo w Pythonie</h3><div class="pr-res-in"><div>${pyBlock(['import numpy as np', 'from scipy.optimize import curve_fit', '', 'def model(t, tau, y_inf):', `    return y_inf + (${num(y0, 4)} - y_inf) * np.exp(-t / tau)`, '', 'popt, pcov = curve_fit(model, t, y, p0=[80, 100])', 'perr = np.sqrt(np.diag(pcov))'], { label: 'Dopasowanie krzywej funkcją curve_fit' })}</div>
      <div><div class="dm">${K(R`\Sigma=` + tm_(F.cov), true)}</div><div class="dm">${K(al(R`\sigma_{\tau}`, R`\sqrt{${tn(F.cov[0][0], 3)}}`, tn(F.se[0], 3)), true)}</div>
      <p class="note">Powyżej widzisz macierz kowariancji i niepewność dla bieżących danych, obliczone dokładnie tym samym wzorem, z którego korzysta funkcja <code>curve_fit</code>. Ponieważ model jest nieliniowy, należy podać rozsądny punkt startowy <code>p0</code> (domyślnie <code>curve_fit</code> przyjmuje same jedynki) — nietrafiony start może skierować metodę do innego minimum albo zakłócić zbieżność.</p></div></div>`;
    [sS.el, row].forEach(e => e.classList.toggle('off', !sim())); bClr.disabled = !S.reps;
    const uncTxt = bad(F) ? 'niepewności stałej czasowej nie da się wyznaczyć' : `niepewność stałej czasowej wynosi ${num(F.se[0], 3)} s`, okU = !bad(F) && F.se[0] <= 5;
    const cHint = S.src !== '16' ? ' Przełącz zapis na zawodnika nr 16.' : !okU ? ' Przy tak krótkiej obserwacji niepewność przekracza 5 s.' : S.T > goalT() + 5 ? ' Spróbuj skrócić obserwację: krótszy zapis również wystarczy.' : '';
    chal.set(S.src === '16' && okU && S.T <= goalT() + 5, sim() ? 'Wybrano symulację: przełącz zapis na zawodnika nr 16.' : `Dla zawodnika nr ${S.src} (czas obserwacji ${S.T} s) ${uncTxt}.${cHint}`);
  }
  const tm_ = A => tm(A.map(r => r.map(v => (Math.abs(v) > 1e6 ? Infinity : v))), 3);
  const rmsOf = p => Math.sqrt(S.d.t.reduce((s, t, i) => s + (PM.hrModel(p, t, S.d.y0) - S.d.y[i]) ** 2, 0) / S.d.t.length);
  pP.pickable((x, y) => { S.probe = [Math.max(3, x), y]; draw(); status.className = 'status'; status.textContent = `Wybrano parametry ${num(S.probe[0], 3)} s i ${num(S.probe[1], 4)} ud./min: RMSE tej krzywej wynosi ${num(rmsOf(S.probe), 3)} ud./min wobec ${num(rmsOf(S.F.p), 3)} ud./min dla krzywej najlepiej dopasowanej.`; });
  const select = () => { S.reps = null; S.cov = null; measure(true); };
  const setT = v => { S.T = v; S.end = v >= fullT(); S.reps = null; S.cov = null; measure('T'); };
  const runner = Runner(() => { const max = fullT(); S.T = Math.min(max, S.T + 1); S.end = S.T >= max; return S.T < max; }, () => S.speed, on => { bPlay.textContent = on ? '❚❚ Pauza' : '▶ Odtwórz napływ danych'; });
  runner.onframe = () => { S.reps = null; S.cov = null; measure('T'); };
  who.onchange = v => { runner.stop(); S.src = v; select(); }; tS.oninput = v => { runner.stop(); setT(v); }; spC.onchange = v => { S.speed = v; }; sS.oninput = v => { runner.stop(); S.sigma = v; select(); };
  pD.pickable(x => { runner.stop(); tS.set(Math.max(TMIN, Math.min(fullT(), Math.round(x)))); });
  zoomC.onchange = v => { S.zoom = v; const reps = S.reps, cov = S.cov; measure(true); if (reps) { S.reps = reps; S.cov = cov; viewWithReps(); draw(); } };
  root._live = () => { const F = S.F; return { tau: `$\\tau=${tn(F.p[0], 4)}$ s`, yinf: `$y_{\\infty}=${tn(F.p[1], 4)}$ ud./min`, y0: `$y_0=${tn(S.d.y0, 4)}$ ud./min`, nmeas: `$n=${F.n}$`,
    perr: `$\\sigma_{\\tau}=${tn(F.se[0], 3)}$ s, $\\sigma_{y}=${tn(F.se[1], 3)}$ ud./min`, corr: `$\\rho=${tn(F.rho, 3)}$`, sigma: `odchylenie standardowe reszt po dopasowaniu: $${tn(F.s, 3)}$ ud./min` + (sim() ? `; szum dodany w symulacji: $${tn(S.sigma, 2)}$ ud./min` : ''), pcov: `$\\Sigma=${tm_(F.cov)}$` }; };

  const set = (src, T, s, z = 'all') => { runner.stop(); who.set(src, false); zoomC.set(z, false); S.src = src; S.T = T === Infinity ? 0 : T; S.end = T === Infinity; S.zoom = z; if (s) { sS.set(s, false); S.sigma = s; } select(); };   // z: axis range of the parameter plot
  const A = fitOf(16, Infinity), A2 = fitOf(16, 120), A1 = fitOf(16, 60), B = fitOf(12, Infinity), B2 = fitOf(12, 120), X1 = fitOf(1, Infinity), X10 = fitOf(10, Infinity), dse = Math.hypot(A.se[0], B.se[0]), t2 = (F, n = 3) => `$${tn(F.p[0], n)}\\pm${tn(F.se[0], 2)}$`;
  const missions = Missions('praktyka-niepewnosc', [
    { t: 'Co oznacza zapis „plus minus”', q: R`Dla zawodnika nr 16 dopasowanie daje $\tau=$ ${t2(A)} s. Pomiaru rzeczywistego nie da się powtórzyć w tych samych warunkach, ale symulację już tak: wybierz wariant „symulacja” i powtórz pomiar ${NREP} razy. **Zastanów się:** w jakiej części powtórzeń przedział $\tau\pm\sigma_{\tau}$ obejmie rzeczywistą wartość $70$ s, a w jakiej przedział dwukrotnie szerszy?`,
      acts: [['Zawodnik nr 16', () => set('16', Infinity, 0, 'fit')], [`Symulacja, ${NREP} powtórzeń`, () => { set('sim', Infinity, 3, 'fit'); repeat(); }]],
      a: R`W przybliżeniu w dwóch trzecich powtórzeń (dokładniej w $68\%$ dla błędów o rozkładzie normalnym), a przedział $\pm 2\sigma_{\tau}$ — w około $95\%$. Niepewność wyznaczona z pojedynczego pomiaru dobrze przewiduje rozrzut wielokrotnych powtórzeń: chmura punktów odpowiada kształtem i rozmiarem elipsom niepewności. Środek elips jest przesunięty względem gwiazdki, ponieważ bieżący pomiar jest jedną z losowych realizacji. Zapis ${t2(A)} s nie oznacza zatem gwarancji, że wartość rzeczywista na pewno leży w tym przedziale.` },
    { t: 'Porównanie tempa regeneracji dwóch zawodników', q: R`Porównaj pełne zapisy zawodników nr 16 i nr 12. **Zastanów się:** czy różnica ich stałych czasowych przewyższa rozrzut wynikający z samego szumu? Jak wyznaczyć niepewność różnicy dwóch niezależnych wyników?`,
      acts: [['Zawodnik nr 16', () => set('16', Infinity, 0, 'fit')], ['Zawodnik nr 12', () => set('12', Infinity, 0, 'fit')]],
      a: R`Otrzymane wartości to ${t2(A)} s oraz ${t2(B)} s. Różnica wynosi $${tn(B.p[0] - A.p[0], 3)}$ s, a niepewność różnicy dwóch niezależnych oszacowań to $\sqrt{\sigma_1^2+\sigma_2^2}=\sqrt{${tn(A.se[0], 2)}^2+${tn(B.se[0], 2)}^2}\approx${tn(dse, 2)}$ s. Ponieważ różnica jest około $${tn((B.p[0] - A.p[0]) / dse, 2)}$ razy większa od swojej niepewności, nie można jej przypisać samemu szumowi pomiarowemu. Gdyby jednak oba oszacowania miały niepewność rzędu kilkunastu sekund, taka sama różnica nie pozwalałaby na wyciągnięcie żadnego wniosku.` },
    { t: 'Wpływ skrócenia zapisu', q: R`Dla zawodnika nr 16 skróć czas obserwacji do 2 minut, a następnie do 1 minuty; możesz też odtworzyć napływ danych od początku. Kliknij kilka punktów wzdłuż dłuższej i krótszej osi elipsy. **Zastanów się:** dlaczego niepewność rośnie znacznie szybciej, niż wynikałoby ze zmniejszenia liczby próbek? Skąd bierze się wydłużony, ukośny kształt elipsy?`,
      acts: [['Cały zapis', () => set('16', Infinity)], ['2 minuty', () => set('16', 120)], ['1 minuta', () => set('16', 60)], ['▶ Napływ danych', () => { set('16', TMIN); runner.start(); }]],
      a: R`Dla kolejnych długości zapisu otrzymujemy: cały zapis ${t2(A)} s, 2 minuty ${t2(A2)} s, 1 minuta ${t2(A1)} s. W ciągu pierwszej minuty tętno nie zdąży się jeszcze zbliżyć do poziomu spoczynkowego, więc zapis nie pozwala jednoznacznie ustalić wartości $y_{\infty}$. Krzywa o większej stałej czasowej i niższym poziomie końcowym opisuje ten fragment niemal równie dobrze jak krzywa o mniejszej stałej i wyższym poziomie, przez co korelacja oszacowań sięga $${tn(A1.rho, 3)}$. Punktom wzdłuż dłuższej osi elipsy odpowiadają krzywe niemal nierozróżnialne w obrębie pierwszej minuty, które rozbiegają się dopiero poza nią. Elipsa niepewności odpowiada poziomicom tej samej wydłużonej doliny funkcji kosztu, którą poznaliśmy we wprowadzeniu. O dokładności wyznaczenia parametru decyduje zatem nie tylko liczba pomiarów, lecz także to, czy obejmują one fragment przebiegu wrażliwy na ten parametr.` },
    { t: 'Wynik, którego nie należy akceptować', q: R`Sprawdź dopasowania dla pełnych zapisów zawodników nr 1 i nr 10. **Zastanów się:** solver zakończył obliczenia bez błędu i zwrócił liczby. Po jakich oznakach rozpoznać, że nie są one wiarygodne?`,
      acts: [['Zawodnik nr 1', () => set('1', Infinity)], ['Zawodnik nr 10', () => set('10', Infinity)]],
      a: R`Dla zawodnika nr 1 otrzymujemy $\tau=$ ${t2(X1)} s oraz poziom końcowy $${tn(X1.p[1], 3)}$ ud./min, czyli wartość ujemną. Dla zawodnika nr 10 stała czasowa ${t2(X10)} s przekracza długość całego pomiaru. W obu przypadkach tętno pod koniec rejestracji nadal wyraźnie opada — w zapisie brakuje fazy wypłaszczenia krzywej, więc poziomu końcowego nie da się wiarygodnie wyznaczyć. Wskazują na to trzy objawy: wartości niefizyczne albo wykraczające poza czas trwania pomiaru, niepewność o rząd wielkości większa niż w zapisach z wyraźnym wypłaszczeniem (a przy dalszym skróceniu zapisu wręcz porównywalna z samą wartością parametru) oraz korelacja oszacowań bardzo bliska $-1$. Rozwiązaniem może być dłuższy pomiar, zmniejszenie liczby parametrów (np. ustalenie poziomu końcowego na podstawie tętna spoczynkowego) albo rezygnacja z dopasowania dla tak krótkiego zapisu.` },
    { t: 'Mała niepewność, duży błąd', q: R`Dla zawodnika nr 12 porównaj wynik z 2 minut z wynikiem dla całego zapisu i przyjrzyj się wykresowi reszt. **Zastanów się:** czy przedziały niepewności obu wyników się pokrywają? O jakich założeniach stojących za wzorem na macierz kowariancji świadczy ta rozbieżność?`,
      acts: [['Nr 12, 2 minuty', () => set('12', 120)], ['Nr 12, cały zapis', () => set('12', Infinity)]],
      a: R`Z pierwszych dwóch minut otrzymujemy ${t2(B2)} s, a z całego zapisu ${t2(B)} s — przedziały niepewności są rozłączne, choć oba wyniki pochodzą z tego samego pomiaru. Wzór na macierz kowariancji zakłada poprawną postać modelu oraz wzajemną niezależność błędów pomiarowych, a tutaj oba założenia są naruszone. Rzeczywisty spadek tętna jest tylko w przybliżeniu wykładniczy, więc krzywa dopasowana do początku źle ekstrapoluje dalszy przebieg. Ponadto reszty układają się w długie serie o tym samym znaku: autokorelacja sąsiednich reszt wynosi $${tn(PM.lag1(B.res), 2)}$ zamiast zera, przez co kilkaset próbek wnosi znacznie mniej niezależnej informacji, niż sugeruje liczba punktów. Niepewność z macierzy kowariancji zakłada poprawną postać modelu oraz niezależny szum — przy błędnym doborze modelu lub dodatniej autokorelacji reszt potrafi znacznie zaniżać rzeczywisty błąd i nie wykrywa błędu systematycznego.` },
  ]);
  const warn = el('div', '', box('nb', 'Co warto zapamiętać', R`Dopasowany parametr podany bez niepewności jest niepełnym wynikiem, na podstawie którego nie można rzetelnie porównywać pomiarów. Niepewność wynika z tej samej macierzy $J^{\mathsf{T}}J$, która w metodzie Gaussa–Newtona wyznaczała kierunek kroku, dlatego bardzo mała krzywizna funkcji kosztu w jednym z kierunków (złe uwarunkowanie) powoduje jednocześnie wolną zbieżność metod gradientowych pierwszego rzędu, wrażliwość numeryczną metod drugiego rzędu oraz dużą niepewność parametrów. Zanim przyjmiesz wynik dopasowania, sprawdź trzy rzeczy: czy otrzymane wartości mają sens fizyczny, czy na wykresie reszt nie widać systematycznych odchyleń oraz czy zapis obejmuje fragment przebiegu, na którym badany parametr wyraźnie wpływa na kształt krzywej.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, warn);
  measure(true);
  return { el: root };
}
