/* =====================================================================
   Page "Optymalizacja w praktyce", part 1: ready-made solvers and the uncertainty of fitted parameters.
   Measured data: heart rate after a graded exercise test (ACTES, see practice_data.js). A simulated record
   with known parameters is kept as a check of what the reported uncertainty means.
   ===================================================================== */
function PrFit() {
  const SIM = { tau: 70, yinf: 110, y0: 172 }, NREP = 200, P0 = [80, 100], TSIM = 220;
  const S = { src: '16', T: Infinity, sigma: 3, seed: 1, d: null, F: null, reps: null, cov: null, probe: null, view: null };
  const sim = () => S.src === 'sim', bad = F => F.p[0] >= 4999 || F.se[0] > F.p[0];
  const fitOf = (id, T) => { const d = PM.recSlice(id, T); return PM.hrFit(d.t, d.y, P0, d.y0); };
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-fit';
  prHead(root, 1, prPart('niepewnosc').title); prLinks(root, 'niepewnosc');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Po teście wysiłkowym na cykloergometrze sportowiec przestaje pedałować, a aparatura nadal zapisuje jego tętno. Szybkość, z jaką tętno wraca do normy, jest miarą wydolności. We wstępie opisaliśmy ten powrót krzywą $\hat{y}(t)=y_{\infty}+(y_0-y_{\infty})\,e^{-t/\tau}$ i odczytaliśmy stałą czasową $\tau$. Tutaj dopasowujemy tę samą krzywą do rzeczywistych zapisów.

**Pytanie.** Jeden zawodnik ma $\tau=70$ s, drugi $92$ s. Czy pierwszy naprawdę regeneruje się szybciej, czy to przypadek? Każdy pomiar zawiera szum, więc powtórzony dałby trochę inny wynik. Trzeba wiedzieć, o ile inny: to jest niepewność oszacowania.

**Narzędzie.** W codziennej pracy nie pisze się własnego optymalizatora: używa się sprawdzonych funkcji bibliotecznych. Funkcja <code>curve_fit</code> dopasowuje krzywą $y\approx\text{model}(t,\theta)$ i zwraca dwa wyniki. Pierwszy to oszacowane parametry $\hat{\theta}$ (<code>popt</code>), tutaj $\tau$ i $y_{\infty}$. Drugi to ich macierz kowariancji (covariance matrix) $\Sigma$ (<code>pcov</code>):

$$\Sigma=\hat\sigma^2\,(J^{\mathsf{T}}J)^{-1},\qquad \hat\sigma^2=\frac{1}{n-2}\sum_i r_i^2$$

Tutaj $J$ to jakobian reszt w punkcie rozwiązania, ten sam, z którego korzysta metoda Gaussa–Newtona, a $\hat\sigma$ to rozrzut reszt. Liczba $2$ w mianowniku to liczba dopasowanych parametrów.

**Niepewność.** Pierwiastek z elementu przekątnej to niepewność parametru, nazywana błędem standardowym (standard error): $\sigma_{\theta_j}=\sqrt{\Sigma_{jj}}$. Tutaj $\sigma_{\tau}=\sqrt{\Sigma_{00}}$ oraz $\sigma_{y}=\sqrt{\Sigma_{11}}$. Wynik zapisuje się jako $\tau\pm\sigma_{\tau}$.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Trzy gotowe narzędzia z modułu <code>scipy.optimize</code></h3>
      <div class="tblw"><table class="tbl pr-tools"><thead><tr><th>Funkcja</th><th>Co podajesz</th><th>Co otrzymujesz</th></tr></thead><tbody>
        <tr><td><code>minimize</code></td><td>dowolną funkcję kosztu <code>f</code>, która zwraca jedną liczbę, oraz punkt startowy <code>x0</code></td><td>punkt minimum i wartość kosztu</td></tr>
        <tr><td><code>least_squares</code></td><td>funkcję <code>r</code>, która zwraca wektor reszt, oraz punkt startowy <code>x0</code></td><td>parametry, reszty i jakobian</td></tr>
        <tr><td><code>curve_fit</code></td><td>wzór modelu, dane <code>t</code>, <code>y</code> i punkt startowy <code>p0</code></td><td>parametry <code>popt</code> i ich macierz kowariancji <code>pcov</code></td></tr></tbody></table></div>
      <p class="note">Wewnątrz tych funkcji działają metody z poprzednich tematów w dopracowanej postaci. <code>minimize</code> używa domyślnie metody quasi-newtonowskiej (BFGS, a przy ograniczeniach pudełkowych L-BFGS-B): zamiast obliczać hesjan, buduje jego przybliżenie z kolejnych gradientów. Dwie pozostałe funkcje rozwiązują zadanie najmniejszych kwadratów odmianami metody Gaussa–Newtona z tłumieniem (temat 6): metodą Levenberga–Marquardta albo metodą obszaru zaufania (trust region).</p>
      ${prSource('Zapisy tętna: 6 z 18 młodych sportowców, każde uderzenie serca od chwili zakończenia wysiłku.', 'Pominięto uderzenia serca o błędnym odstępie.')}</div>`;

  // ---------- the experiment
  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const who = Chips({ label: 'Zapis tętna', aria: 'zapis tętna', value: '16', options: [...ACTES.order.map(id => ({ v: String(id), label: 'nr ' + id })), { v: 'sim', label: 'symulacja' }] });
  const dur = Chips({ label: 'Wykorzystana część zapisu', aria: 'wykorzystana część zapisu', value: Infinity, options: [{ v: Infinity, label: 'cały' }, { v: 120, label: '2 minuty' }, { v: 60, label: '1 minuta' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Pomiar</h3>'; c1.append(who.el, dur.el);
  c1.append(el('small', 'fix3', 'Numery oznaczają zawodników ze zbioru danych. Zapisy trwają od 3 do 5 minut. Symulacja naśladuje zapis zawodnika nr 16, ale jej prawdziwe parametry są znane: 70 s i 110 ud./min.'));
  const sS = Slider({ label: R`Szum w symulacji $\sigma$ [ud./min]`, aria: 'odchylenie standardowe szumu w symulacji', min: 1, max: 6, step: 0.5, value: 3 });
  const bNew = Btn('Nowy pomiar', 'pri', () => { S.seed++; measure(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; S.cov = null; draw(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Sprawdzenie w symulacji</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(sS.el, row);
  c2.append(el('small', 'fix3', 'Rzeczywistego pomiaru nie da się powtórzyć w tych samych warunkach. Symulację można powtarzać dowolnie i zobaczyć rozrzut wyników, który obliczona niepewność powinna przewidywać.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pD = new Plot({ xlabel: R`t\ [\text{s}]`, ylabel: R`y\ [\text{ud./min}]`, aria: 'Tętno po zakończeniu wysiłku i dopasowana krzywa' });
  const pP = new Plot({ xlabel: R`\tau\ [\text{s}]`, ylabel: R`y_{\infty}`, aria: 'Oszacowania parametrów na płaszczyźnie: stała czasowa i poziom końcowy' });
  const pR = new Plot({ ratio: '1 / 0.2', xlabel: R`t\ [\text{s}]`, ylabel: 'r_i', aria: 'Reszty dopasowania w funkcji czasu' });
  const dCard = plotCard('Dane i dopasowana krzywa', pD, legend([['dot', C.black, 'pomiary użyte do dopasowania'], ['dot', C.ghost, 'pomiary pominięte'], ['line', C.green, R`dopasowany model $\hat{y}(t)$`], ['dash', C.red, 'krzywa dla wskazanych parametrów'], ['line', C.ghost, 'krzywe z powtórzeń symulacji']]));
  dCard.append(el('p', 'note', 'Gdy wykorzystana jest tylko część zapisu, krzywą narysowano także poza nią: widać, czy przewiduje dalszy przebieg tętna.'));
  const pCard = plotCard('Oszacowania parametrów <small>kliknij, aby zobaczyć krzywą dla wskazanej pary</small>', pP,
    legend([['dot', C.green, 'wynik dopasowania'], ['line', C.green, R`obszar niepewności $1\sigma$`], ['dash', C.green, R`obszar $2\sigma$`], ['ring', C.red, 'wskazane parametry'], ['dot', C.ink3, 'powtórzenia symulacji'], ['star', C.black, 'wartości prawdziwe (symulacja)']]));
  pCard.append(el('p', 'note', 'Elipsy obliczono z macierzy kowariancji jednego dopasowania. Krzyż pokazuje przedziały: wynik plus minus niepewność. Zakres osi dobierany jest po każdej zmianie zapisu.'));
  const plots = el('div', 'plots'); plots.append(dCard, pCard);
  const rCard = plotCard(R`Reszty $r_i$ <small>różnica między modelem a pomiarem</small>`, pR);
  rCard.append(el('p', 'note', 'Gdyby błędy pomiarów były niezależne, reszty rozkładałyby się losowo wokół zera. Długie fale oznaczają, że błędy sąsiednich pomiarów mają ten sam znak.'));
  const stats = Stats([['tau', R`Stała czasowa $\tau\pm\sigma_{\tau}$`, 'perr'], ['yinf', R`Poziom końcowy $y_{\infty}\pm\sigma_{y}$`, 'perr'], ['rho', R`Korelacja oszacowań $\rho$`, 'corr'], ['s', R`Rozrzut reszt $\hat\sigma$`, 'sigma'], ['l1', 'Korelacja sąsiednich reszt', null], ['c', 'Trafienia ±1σ | ±2σ w symulacji', null]]);
  const chal = Challenge('praktyka-niepewnosc', R`Trener chce skrócić pomiar po wysiłku. Wybierz dla zawodnika nr 16 najkrótszą część zapisu, przy której niepewność stałej czasowej nie przekracza $5$ s. Potem sprawdź, jak takie samo skrócenie wpływa na wynik zawodnika nr 12.`);
  const res = el('section', 'card pr-res');
  main.append(status, plots, rCard, stats.el, chal.el, res); lab.append(side, main);

  const tmax = () => (sim() ? (S.T === Infinity ? TSIM : S.T) : S.T);
  function measure(fresh) {
    if (sim()) { S.d = Object.assign(PM.hrData(M.rng(1000 + S.seed), tmax(), S.sigma, SIM), { y0: SIM.y0 }); S.all = null; }
    else { S.d = PM.recSlice(+S.src, S.T); S.all = PM.recSlice(+S.src); }
    S.F = PM.hrFit(S.d.t, S.d.y, P0, S.d.y0); S.probe = null;
    if (fresh || !S.view) {   // the axes of the parameter plane follow the selected record, not every new simulated measurement
      const F = S.F, c = sim() ? [SIM.tau, SIM.yinf] : F.p, h0 = Math.min(400, Math.max(4, 4.5 * F.se[0])), h1 = Math.min(160, Math.max(2, 4.5 * F.se[1]));
      S.view = bad(F) ? [0, 800, -260, 200] : [Math.max(0, c[0] - h0), c[0] + h0, c[1] - h1, c[1] + h1];
    }
    const F = S.F;
    status.className = 'status' + (bad(F) || F.p[1] < 30 ? ' bad' : '');
    status.textContent = bad(F) ? 'Dopasowanie nie znalazło sensownego rozwiązania: zapis kończy się, zanim tętno zacznie się wypłaszczać, więc dane nie wyznaczają ani stałej czasowej, ani poziomu końcowego.'
      : F.p[1] < 30 ? `Optymalizator zwrócił wynik, ale poziom końcowy ${num(F.p[1], 3)} ud./min nie ma sensu fizjologicznego. Liczby trzeba ocenić, zanim się im zaufa.`
      : sim() ? 'Symulowany pomiar i dopasowany model. Niepewności obliczono z macierzy kowariancji tego jednego dopasowania.' : `Zapis zawodnika nr ${S.src}: ${S.d.t.length} uderzeń serca w ${Math.round(S.d.t[S.d.t.length - 1])} s. Niepewności obliczono z macierzy kowariancji tego dopasowania.`;
    draw();
  }
  function repeat() {
    if (!sim()) return;
    const g = M.rng(7000 + S.seed); S.reps = [];
    for (let k = 0; k < NREP; k++) { const d = PM.hrData(g, tmax(), S.sigma, SIM); S.reps.push(PM.hrFit(d.t, d.y, P0, SIM.y0)); }
    const hit = k => S.reps.filter(F => Math.abs(F.p[0] - SIM.tau) <= k * F.se[0]).length / NREP; S.cov = [hit(1), hit(2)];
    status.className = 'status'; status.textContent = `Symulowany pomiar powtórzono ${NREP} razy, za każdym razem z nowym szumem. Rozrzut stałej czasowej w powtórzeniach: ${num(PM.sdev(S.reps.map(F => F.p[0])), 3)} s; niepewność obliczona z jednego pomiaru: ${num(S.F.se[0], 3)} s.`;
    draw();
  }
  const ellipse = (F, k) => { const l11 = Math.sqrt(F.cov[0][0]), l21 = F.cov[0][1] / l11, l22 = Math.sqrt(Math.max(0, F.cov[1][1] - l21 * l21)); return Array.from({ length: 73 }, (_, i) => { const a = i * Math.PI / 36; return [F.p[0] + k * l11 * Math.cos(a), F.p[1] + k * (l21 * Math.cos(a) + l22 * Math.sin(a))]; }); };
  const pm = (v, s, u) => (bad(S.F) ? { t: 'nie da się wyznaczyć', c: 'bad' } : `${num(v, 4)} ± ${num(s, 2)}${u}`);
  function draw() {
    const F = S.F, y0 = S.d.y0, pts = S.d.t.map((t, i) => [t, S.d.y[i]]), tm = S.d.t[S.d.t.length - 1];
    pD.setView(0, 310, 80, 200);
    pD.draw = q => {
      if (S.reps) S.reps.slice(0, 40).forEach(r => q.fn(t => PM.hrModel(r.p, t, y0), { color: C.ghost, width: 1, alpha: 0.55, n: 60 }));
      if (S.all) q.dots(S.all.t.map((t, i) => [t, S.all.y[i]]).filter(p => p[0] > tm), { color: C.ghost, r: 1.8, alpha: 0.7 });
      q.dots(pts, { color: C.black, r: 1.9, alpha: 0.6 });
      if (tm < 300) q.vline(tm, { dash: [5, 4], color: C.ink3 });
      if (S.probe) q.fn(t => PM.hrModel(S.probe, t, y0), { color: C.red, width: 2, dash: [6, 4], n: 200 });
      q.fn(t => PM.hrModel(F.p, t, y0), { color: C.green, width: 2.8, n: 200 });
    };
    pD.render();
    pP.setView(...S.view);
    pP.draw = q => {
      if (S.reps) q.dots(S.reps.map(r => r.p), { color: C.ink3, r: 2.2, alpha: 0.5 });
      if (!bad(F)) { q.path(ellipse(F, 2), { color: C.green, width: 1.6, dash: [6, 4] }); q.path(ellipse(F, 1), { color: C.green, width: 2.4 });
        q.seg(F.p[0] - F.se[0], F.p[1], F.p[0] + F.se[0], F.p[1], { color: C.green, width: 1.4 }); q.seg(F.p[0], F.p[1] - F.se[1], F.p[0], F.p[1] + F.se[1], { color: C.green, width: 1.4 }); }
      if (sim()) q.star(SIM.tau, SIM.yinf);
      q.dots([F.p], { color: C.green, r: 5.5, stroke: '#fff', lw: 1.5 });
      if (S.probe) q.dots([S.probe], { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 });
    };
    pP.render();
    pR.setView(0, 310, -16, 16);
    pR.draw = q => { q.hline(0, { color: C.ink3 }); q.path(S.d.t.map((t, i) => [t, F.res[i]]), { color: C.red, width: 1.3 }); };
    pR.render();
    stats.set({ tau: pm(F.p[0], F.se[0], ' s'), yinf: pm(F.p[1], F.se[1], ''), rho: num(F.rho, 3), s: num(F.s, 3) + ' ud./min', l1: num(PM.lag1(F.res), 2), c: S.cov ? `${pct(S.cov[0])} | ${pct(S.cov[1])}` : '—' });
    res.innerHTML = `<h3 class="card-h">To samo w Pythonie</h3><div class="pr-res-in"><div>${pyBlock(['import numpy as np', 'from scipy.optimize import curve_fit', '', 'def model(t, tau, y_inf):', `    return y_inf + (${num(y0, 4)} - y_inf) * np.exp(-t / tau)`, '', 'popt, pcov = curve_fit(model, t, y, p0=[80, 100])', 'perr = np.sqrt(np.diag(pcov))'], { label: 'Dopasowanie krzywej funkcją curve_fit' })}</div>
      <div><div class="dm">${K(R`\Sigma=` + tm_(F.cov), true)}</div><div class="dm">${K(al(R`\sigma_{\tau}`, R`\sqrt{${tn(F.cov[0][0], 3)}}`, tn(F.se[0], 3)), true)}</div>
      <p class="note">Macierz kowariancji i niepewność dla danych z wykresu, obliczone na tej stronie tym samym wzorem, którego używa <code>curve_fit</code>. Punkt startowy <code>p0</code> jest potrzebny, bo zadanie jest nieliniowe: zły start może zaprowadzić metodę do innego rozwiązania albo ją zatrzymać.</p></div></div>`;
    [sS.el, row].forEach(e => e.classList.toggle('off', !sim())); bClr.disabled = !S.reps;
    chal.set(S.src === '16' && S.T === 120 && F.se[0] <= 5, sim() ? 'wybierz zapis zawodnika nr 16.' : `zawodnik nr ${S.src}, ${S.T === Infinity ? 'cały zapis' : S.T === 120 ? '2 minuty' : '1 minuta'}, niepewność stałej czasowej ${bad(F) ? 'nie da się wyznaczyć' : num(F.se[0], 3) + ' s'}${S.src === '16' && S.T === Infinity ? ' (możliwy jest krótszy zapis)' : ''}.`);
  }
  const tm_ = A => tm(A.map(r => r.map(v => (Math.abs(v) > 1e6 ? Infinity : v))), 3);
  const rmsOf = p => Math.sqrt(S.d.t.reduce((s, t, i) => s + (PM.hrModel(p, t, S.d.y0) - S.d.y[i]) ** 2, 0) / S.d.t.length);
  pP.pickable((x, y) => { S.probe = [Math.max(3, x), y]; draw(); status.className = 'status'; status.textContent = `Wskazano parametry ${num(S.probe[0], 3)} s i ${num(S.probe[1], 4)} ud./min: typowa reszta tej krzywej to ${num(rmsOf(S.probe), 3)} ud./min, a krzywej najlepiej dopasowanej ${num(rmsOf(S.F.p), 3)} ud./min.`; });
  const select = () => { S.reps = null; S.cov = null; measure(true); };
  who.onchange = v => { S.src = v; select(); }; dur.onchange = v => { S.T = v; select(); }; sS.oninput = v => { S.sigma = v; select(); };
  root._live = () => { const F = S.F; return { tau: `$\\tau=${tn(F.p[0], 4)}$ s`, yinf: `$y_{\\infty}=${tn(F.p[1], 4)}$ ud./min`, y0: `$y_0=${tn(S.d.y0, 4)}$ ud./min`, nmeas: `$n=${F.n}$`,
    perr: `$\\sigma_{\\tau}=${tn(F.se[0], 3)}$ s, $\\sigma_{y}=${tn(F.se[1], 3)}$ ud./min`, corr: `$\\rho=${tn(F.rho, 3)}$`, sigma: `rozrzut reszt po dopasowaniu: $${tn(F.s, 3)}$ ud./min` + (sim() ? `; szum dodany w symulacji: $${tn(S.sigma, 2)}$ ud./min` : ''), pcov: `$\\Sigma=${tm_(F.cov)}$` }; };

  const set = (src, T, s) => { who.set(src, false); dur.set(T, false); S.src = src; S.T = T; if (s) { sS.set(s, false); S.sigma = s; } select(); };
  const A = fitOf(16, Infinity), A2 = fitOf(16, 120), A1 = fitOf(16, 60), B = fitOf(12, Infinity), B2 = fitOf(12, 120), X1 = fitOf(1, Infinity), X10 = fitOf(10, Infinity), dse = Math.hypot(A.se[0], B.se[0]), t2 = (F, n = 3) => `$${tn(F.p[0], n)}\\pm${tn(F.se[0], 2)}$`;
  const missions = Missions('praktyka-niepewnosc', [
    { t: 'Co znaczy „plus minus”', q: R`Dla zawodnika nr 16 dopasowanie daje $\tau=$ ${t2(A)} s. Rzeczywistego pomiaru nie da się powtórzyć, ale symulację tak: przełącz zapis na „symulacja” i powtórz pomiar ${NREP} razy. **Zastanów się:** w jakiej części powtórzeń przedział $\tau\pm\sigma_{\tau}$ obejmie prawdziwą wartość $70$ s? A przedział dwa razy szerszy?`,
      acts: [['Zawodnik nr 16', () => set('16', Infinity)], [`Symulacja, ${NREP} powtórzeń`, () => { set('sim', Infinity, 3); repeat(); }]],
      a: R`W około dwóch trzecich powtórzeń (ściślej: w $68\%$ dla błędów o rozkładzie normalnym), a dla przedziału $\pm 2\sigma_{\tau}$ w około $95\%$. Niepewność obliczona z jednego pomiaru przewiduje więc rozrzut wielu pomiarów: chmura punktów ma ten sam kształt i rozmiar co elipsy. Elipsy są przesunięte względem gwiazdki, bo bieżący pomiar sam jest jednym z losowych wyników. Zapis „${t2(A)} s” nie znaczy, że prawdziwa wartość na pewno leży w tym przedziale.` },
    { t: 'Który zawodnik regeneruje się szybciej', q: R`Porównaj całe zapisy zawodników nr 16 i nr 12. **Zastanów się:** czy różnica stałych czasowych jest większa, niż można oczekiwać po samym szumie? Jak obliczyć niepewność różnicy dwóch wyników?`,
      acts: [['Zawodnik nr 16', () => set('16', Infinity)], ['Zawodnik nr 12', () => set('12', Infinity)]],
      a: R`Wyniki to ${t2(A)} s i ${t2(B)} s. Różnica wynosi $${tn(B.p[0] - A.p[0], 3)}$ s, a niepewność różnicy dwóch niezależnych wyników to $\sqrt{\sigma_1^2+\sigma_2^2}=\sqrt{${tn(A.se[0], 2)}^2+${tn(B.se[0], 2)}^2}\approx${tn(dse, 2)}$ s. Różnica jest około $${tn((B.p[0] - A.p[0]) / dse, 2)}$ razy większa od swojej niepewności: tak duża nie powstaje przypadkiem. Gdyby oba wyniki miały niepewność kilkunastu sekund, ta sama różnica niczego by nie dowodziła.` },
    { t: 'Krótszy zapis', q: R`Dla zawodnika nr 16 wykorzystaj tylko 2 minuty zapisu, a potem tylko 1 minutę. Kliknij też kilka punktów wzdłuż elipsy i w poprzek niej. **Zastanów się:** dlaczego niepewność rośnie znacznie szybciej, niż maleje liczba pomiarów? Dlaczego elipsa jest wydłużona i ukośna?`,
      acts: [['Cały zapis', () => set('16', Infinity)], ['2 minuty', () => set('16', 120)], ['1 minuta', () => set('16', 60)]],
      a: R`Wyniki: cały zapis ${t2(A)} s, 2 minuty ${t2(A2)} s, 1 minuta ${t2(A1)} s. W pierwszej minucie tętno jeszcze nie zbliża się do poziomu końcowego, więc dane nie mówią, gdzie ten poziom leży. Krzywa o dłuższej stałej czasowej i niższym poziomie końcowym pasuje do nich prawie tak samo dobrze jak krzywa o krótszej stałej i wyższym poziomie: korelacja oszacowań dochodzi do $${tn(A1.rho, 3)}$. Punktom leżącym wzdłuż dłuższej osi elipsy odpowiadają krzywe, które w zakresie danych są prawie nieodróżnialne, a rozchodzą się tuż poza nim. Elipsa niepewności to przekrój doliny kosztu tuż nad jej dnem, tej samej wydłużonej doliny, którą pokazywał wstęp. O niepewności decyduje nie tylko liczba pomiarów, lecz także to, czy obejmują one fragment przebiegu, w którym parametr wpływa na kształt krzywej.` },
    { t: 'Wynik, którego nie wolno przyjąć', q: R`Obejrzyj dopasowania dla zawodników nr 1 i nr 10 (całe zapisy). **Zastanów się:** optymalizator zakończył pracę bez błędu i podał liczby. Po czym poznać, że nie należy im ufać?`,
      acts: [['Zawodnik nr 1', () => set('1', Infinity)], ['Zawodnik nr 10', () => set('10', Infinity)]],
      a: R`Dla zawodnika nr 1 wynik to $\tau=$ ${t2(X1)} s i poziom końcowy $${tn(X1.p[1], 3)}$ ud./min, czyli ujemne tętno. Dla zawodnika nr 10 stała czasowa ${t2(X10)} s jest dłuższa niż sam zapis. U obu tętno w chwili zakończenia zapisu wciąż opada: dane nie zawierają wypłaszczenia, więc poziomu końcowego nie da się z nich odczytać. Sygnały ostrzegawcze są trzy: wartości bez sensu fizycznego, niepewność porównywalna z samym wynikiem i korelacja oszacowań bardzo bliska $-1$. Wyjścia też są trzy: dłuższy zapis, mniej parametrów (poziom końcowy przyjęty z pomiaru tętna spoczynkowego) albo rezygnacja z wniosku.` },
    { t: 'Pewny i błędny', q: R`Dla zawodnika nr 12 porównaj wynik z 2 minut z wynikiem z całego zapisu. Obejrzyj wykres reszt. **Zastanów się:** oba wyniki mają podaną niepewność. Czy przedziały się pokrywają? Co to mówi o założeniach, na których opiera się wzór?`,
      acts: [['Nr 12, 2 minuty', () => set('12', 120)], ['Nr 12, cały zapis', () => set('12', Infinity)]],
      a: R`Z dwóch minut otrzymuje się ${t2(B2)} s, a z całego zapisu ${t2(B)} s. Przedziały są rozłączne, choć oba wyniki pochodzą z tego samego pomiaru. Wzór na macierz kowariancji zakłada, że model jest poprawny, a błędy kolejnych pomiarów są niezależne. Oba założenia są tu naruszone. Powrót tętna tylko w przybliżeniu jest wykładniczy, więc krzywa dopasowana do początku źle przewiduje koniec. Reszty układają się w długie fale: korelacja sąsiednich reszt wynosi $${tn(PM.lag1(B.res), 2)}$ zamiast zera, czyli kilkaset pomiarów niesie znacznie mniej informacji niż kilkaset pomiarów niezależnych. Niepewność z macierzy kowariancji opisuje wyłącznie wpływ szumu i jest dolnym oszacowaniem. Nie chroni przed błędem samego modelu.` },
  ]);
  const warn = el('div', '', box('nb', 'Co warto zapamiętać', R`Dopasowany parametr bez niepewności jest wynikiem niepełnym. Niepewność wynika z tej samej macierzy $J^{\mathsf{T}}J$, która w metodzie Gaussa–Newtona wyznaczała krok: płaska dolina kosztu oznacza zarówno wolną zbieżność, jak i dużą niepewność. Zanim zaufasz liczbom, sprawdź trzy rzeczy: czy wartości mają sens fizyczny, czy reszty nie wykazują regularności i czy dane obejmują zakres, w którym parametr wpływa na kształt krzywej.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, warn);
  measure(true);
  return { el: root };
}
