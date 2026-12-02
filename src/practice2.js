/* =====================================================================
   Page "Optymalizacja w praktyce", parts 3-5 (see practice.js for the overview, the glossary and the questions).
   ===================================================================== */

/* =====================================================================
   Part 3: mini-batch SGD by epochs
   ===================================================================== */
function PrSgd() {
  const P = PM.sgdData(5), N = P.n, MAXE = 40, LO = 1e-5, SPEED = { 1: 1600, 16: 50, 64: 14, 400: 4 };
  const S = { B: 16, lr: 0.05, shuffle: true, seed: 1 }, ghosts = [];
  let Q = null;   // the current run
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-sgd';
  prHead(root, 3, PRACTICE.parts[2].title);
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Model wydatku energetycznego ma teraz pięć cech i wyraz wolny, czyli sześć wag, a danych uczących jest ${N}: po jednym wierszu na minutę biegu. Koszt to średni kwadrat reszt, $f(\mathbf{w})=\frac{1}{n}\sum_i(\hat{y}_i-y_i)^2$.

**Po co porcje.** Zwykła metoda spadku gradientu oblicza gradient ze wszystkich próbek i dopiero wtedy wykonuje jeden krok. Dla milionów próbek jeden krok trwałby bardzo długo. Stochastyczny spadek gradientu (stochastic gradient descent, SGD) w każdym kroku używa tylko małej porcji danych (mini-batch) o rozmiarze $B$:

$$\mathbf{w}\leftarrow\mathbf{w}-\alpha\,\nabla f_B(\mathbf{w})$$

gdzie $f_B$ to koszt obliczony tylko dla próbek z bieżącej porcji.

**Trzy pojęcia.** [[bsize|Porcja]] to próbki użyte w jednym kroku. [[epoch|Epoka]] (epoch) to jedno przejście przez wszystkie dane, czyli $n/B$ kroków. Tasowanie (shuffling) to losowa zmiana kolejności próbek przed każdą epoką, dzięki której porcje są za każdym razem inne.

**Punkt odniesienia.** Dla modelu liniowego minimum można obliczyć wprost z układu równań normalnych. Wykres pokazuje więc nadwyżkę kosztu nad tym minimum, $f-f^{*}$. Dla sieci neuronowej takiego wzoru nie ma i zostaje wyłącznie metoda iteracyjna.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Jedna epoka</h3>
      <ol class="algo pr-algo"><li><span>Potasuj kolejność próbek.</span></li><li><span>Podziel próbki na porcje po ${K('B')}.</span></li><li><span><b>Dla każdej porcji:</b></span></li><li class="in1"><span>oblicz koszt porcji i jego gradient,</span></li><li class="in1"><span>przesuń wagi: ${K(R`\mathbf{w}\leftarrow\mathbf{w}-\alpha\,\nabla f_B(\mathbf{w})`)}.</span></li><li><span>Zapisz koszt na całym zbiorze danych.</span></li></ol>
      <p class="note">Gradient kosztu porcji oblicza w programie mechanizm automatycznego różniczkowania. Dane są symulowane (szum pomiaru 1 kcal/min) i zapisane w kolejności rosnącego wydatku energetycznego, jak w teście wysiłkowym o stopniowo zwiększanym obciążeniu.</p></div>`;
  const algo = [...story.querySelectorAll('.pr-algo li')];

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const bC = Chips({ label: R`Rozmiar porcji $B$`, aria: 'rozmiar porcji', value: 16, options: [{ v: 1, label: '1' }, { v: 16, label: '16' }, { v: 64, label: '64' }, { v: N, label: `${N} (wszystkie)` }] });
  const aS = Slider({ label: R`Współczynnik uczenia $\alpha$`, aria: 'współczynnik uczenia alfa', min: 0.005, max: 0.6, step: 0.005, value: 0.05 });
  const shC = Chips({ label: 'Tasowanie przed każdą epoką', aria: 'tasowanie', value: true, options: [{ v: true, label: 'tak' }, { v: false, label: 'nie' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Ustawienia uczenia</h3>'; c1.append(bC.el, aS.el, shC.el);
  const bStep = Btn('Krok', '', () => { runner.stop(); step(); draw(); }), bEp = Btn('Epoka', '', () => { runner.stop(); const e = Q.epoch; let g = 0; while (Q.epoch === e && step() && g++ < N); draw(); });
  const bRun = Btn('▶ Uruchom', 'pri', () => { if (over()) reset(); runner.toggle(); }), bReset = Btn('Od nowa', '', () => reset());
  const bCmp = Btn('Porównaj trzy rozmiary porcji', 'sm', () => compare());
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Przebieg</h3>'; const row = el('div', 'btns'); row.append(bStep, bEp, bRun, bReset); c2.append(row, bCmp);
  c2.append(el('small', 'fix3', `Uczenie trwa najwyżej ${MAXE} epok. Po każdej zmianie ustawień zaczyna się od zerowych wag, a poprzedni przebieg zostaje na wykresie kosztu jako szara linia.`));
  side.append(c1, c2);

  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const tapeCard = el('section', 'card');
  tapeCard.innerHTML = `<div class="plot-t">Dane uczące w kolejności użycia <small>jeden kwadrat to jedna próbka</small></div><div class="tape" role="img" aria-label="Próbki danych uczących w kolejności, w jakiej trafiają do kolejnych porcji"></div>
    ${legend([['sq', 'rgba(0,105,60,.18)', 'mały wydatek energetyczny'], ['sq', C.green, 'duży wydatek'], ['ring', C.black, 'porcja użyta w ostatnim kroku'], ['sq', C.line2, 'porcje już użyte w tej epoce']])}
    <p class="note">Próbki czyta się wierszami, od lewej do prawej. Kolejne porcje to kolejne grupy po ${K('B')} kwadratów.</p>`;
  const tape = tapeCard.querySelector('.tape'), cells = [];
  for (let k = 0; k < N; k++) { const c = el('i'); tape.append(c); cells.push(c); }
  const shade = i => `rgba(0,105,60,${(0.1 + 0.9 * i / (N - 1)).toFixed(3)})`;
  const pL = new Plot({ xlabel: R`\text{epoka}`, ylabel: R`f-f^{*}`, ylog: true, aria: 'Nadwyżka kosztu nad minimum w funkcji numeru epoki' });
  const pY = new Plot({ xlabel: R`y\ \text{zmierzone [kcal/min]}`, ylabel: R`\hat{y}`, aria: 'Przewidywania modelu w funkcji wartości zmierzonych' });
  const lCard = plotCard('Koszt na całym zbiorze <small>skala logarytmiczna</small>', pL, legend([['line', C.green, 'bieżący przebieg, po każdym kroku'], ['dot', C.green, 'po każdej epoce'], ['dash', C.ink3, 'poprzednie przebiegi']]));
  const yCard = plotCard('Przewidywania modelu', pY, legend([['dot', C.ink3, 'próbki uczące'], ['line', C.green, 'przewidywanie równe pomiarowi'], ['ring', C.black, 'porcja użyta w ostatnim kroku']]));
  yCard.append(el('p', 'note', 'Uczenie zaczyna się od zerowych wag, więc na początku wszystkie przewidywania są równe zeru. Dobrze nauczony model układa punkty wzdłuż zielonej linii.'));
  const plots = el('div', 'plots'); plots.append(lCard, yCard);
  const stats = Stats([['e', 'Ukończone epoki', 'epoch'], ['k', 'Krok w bieżącej epoce', 'bsize'], ['s', 'Przetworzone próbki', null], ['f', R`Koszt $f(\mathbf{w})$`, 'f'], ['x', R`Nadwyżka $f-f^{*}$`, 'fstar'], ['d', 'Odległość wag od rozwiązania dokładnego', 'norm']]);
  const chal = Challenge('praktyka-porcje', R`Ustaw porcję $64$ i dobierz współczynnik uczenia tak, aby po trzech epokach nadwyżka kosztu $f-f^{*}$ była mniejsza niż $0.05$. Zbyt krótki krok nie zdąży dojść do minimum, a zbyt długi zostawi za duży szum.`);
  main.append(status, tapeCard, plots, stats.el, chal.el); lab.append(side, main);

  const over = () => Q.dead || Q.epoch >= MAXE;
  const tag = (B, lr, sh) => `B = ${B}, α = ${num(lr, 3)}` + (sh ? '' : ', bez tasowania');
  function newEpoch() { Q.order = S.shuffle ? PM.shuffled(N, Q.g) : Array.from({ length: N }, (_, i) => i); Q.bat = PM.batches(Q.order, S.B); Q.bi = 0; Q.fresh = true; }
  function reset(keep = true) {
    runner.stop();
    if (keep && Q && Q.ep.length > 1) { ghosts.push({ pts: Q.ep, label: tag(Q.B, Q.lr, Q.sh) }); while (ghosts.length > 3) ghosts.shift(); }
    Q = { w: new Array(P.d + 1).fill(0), epoch: 0, g: M.rng(40 + S.seed), hist: [], ep: [], seen: 0, last: null, dead: false, B: S.B, lr: S.lr, sh: S.shuffle, done: false };
    const e0 = P.loss(Q.w) - P.lstar; Q.hist.push([0, e0]); Q.ep.push([0, e0]); newEpoch();
    status.className = 'status'; status.textContent = `Wagi wyzerowano. ${S.B === N ? `Jedna epoka to jeden krok, który korzysta ze wszystkich ${N} próbek` : `Jedna epoka to ${plN(Q.bat.length, 'krok', 'kroki', 'kroków')} po ${S.B} ${S.B === 1 ? 'próbce' : 'próbek'}`}. Wykonaj krok, całą epokę albo uruchom uczenie.`;
    draw();
  }
  function step() {
    if (over()) return false;
    if (Q.bi >= Q.bat.length) newEpoch();
    const idx = Q.bat[Q.bi], gr = P.grad(Q.w, idx); Q.w = Q.w.map((v, j) => v - S.lr * gr[j]); Q.bi++; Q.seen += idx.length; Q.last = idx; Q.fresh = false;
    const L = P.loss(Q.w), ex = L - P.lstar; Q.done = Q.bi >= Q.bat.length;
    if (!Number.isFinite(L) || L > 1e9) { Q.dead = true; status.className = 'status bad'; status.textContent = 'Koszt rośnie bez ograniczeń: współczynnik uczenia jest za duży dla tak małej porcji. Zmniejsz go albo zwiększ porcję.'; return false; }
    Q.hist.push([Q.epoch + Q.bi / Q.bat.length, ex]);
    if (Q.done) { Q.epoch++; Q.ep.push([Q.epoch, ex]); }
    status.className = 'status';
    status.textContent = Q.epoch >= MAXE ? `Wykonano ${MAXE} epok. Nadwyżka kosztu nad minimum: ${num(ex, 3)}.` : Q.done ? `Koniec epoki ${Q.epoch}: każda próbka została użyta dokładnie raz. Przed następną epoką próbki ${S.shuffle ? 'zostaną potasowane na nowo' : 'pozostaną w tej samej kolejności'}.`
      : S.B === N ? 'Gradient ze wszystkich próbek: jeden krok to cała epoka.' : `Krok ${Q.bi} z ${Q.bat.length} w epoce ${Q.epoch + 1}: gradient obliczono tylko z zaznaczonej porcji.`;
    return !over();
  }
  function compare() {
    runner.stop(); ghosts.length = 0;
    for (const B of [1, 16, N]) { const r = PM.sgdRun(P, { batch: B, lr: S.lr, epochs: MAXE, shuffle: S.shuffle, seed: 40 + S.seed }); ghosts.push({ pts: r.hist.map((v, k) => [k, v - P.lstar]), label: tag(B, S.lr, S.shuffle) }); }
    reset(false); status.textContent = `Narysowano trzy pełne przebiegi po ${MAXE} epok dla porcji o rozmiarze 1, 16 i ${N}, z bieżącym współczynnikiem uczenia.`;
  }
  const YS = P.y.map((v, i) => [v, i]);
  function draw() {
    const B = S.B, cur = Q.fresh ? -1 : Q.bi - 1;
    for (let k = 0; k < N; k++) { const c = cells[k], b = Math.floor(k / B); c.style.background = shade(Q.order[k]); c.className = b === cur ? 'cur' : b < cur ? 'done' : ''; }
    algo.forEach((li, i) => li.classList.toggle('on', Q.fresh ? i < 2 : Q.done ? i === 5 : i === 3 || i === 4));
    pL.setView(0, MAXE, LO, 1e3);
    pL.draw = q => {
      ghosts.forEach((g, i) => { const pts = g.pts.map(p => [p[0], Math.max(p[1], LO)]).filter(p => Number.isFinite(p[1])); q.path(pts, { color: C.ink3, width: 1.6, dash: [6, 4] }); const e = pts[Math.min(pts.length - 1, [34, 22, 10][i % 3])]; q.label(e[0], e[1], [[g.label, 'u']], { align: 'center', dy: -12, size: 13.5, color: C.ink2 }); });
      q.path(Q.hist.map(p => [p[0], Math.max(p[1], LO)]), { color: C.green, width: B === 1 ? 1 : 1.8, alpha: B === 1 ? 0.75 : 1 });
      q.dots(Q.ep.map(p => [p[0], Math.max(p[1], LO)]), { color: C.green, r: 3.4 });
    };
    pL.render();
    const pred = P.X.map(r => M.dot(r, Q.w));
    pY.setView(3, 19, -1, 19);
    pY.draw = q => { q.seg(3, 3, 19, 19, { color: C.green, width: 2 }); q.dots(YS.map(([v, i]) => [v, pred[i]]), { color: C.ink3, r: 2.2, alpha: 0.6 });
      if (Q.last && Q.last.length <= 64) q.dots(Q.last.map(i => [P.y[i], pred[i]]), { fill: null, stroke: C.black, color: C.black, r: 5, lw: 1.6 }); };
    pY.render();
    const L = P.loss(Q.w), dist = M.norm(M.sub(Q.w, P.wstar));
    stats.set({ e: `${Q.epoch} z ${MAXE}`, k: `${Q.done ? Q.bat.length : Q.bi} z ${Q.bat.length}`, s: `${Q.seen}`, f: Number.isFinite(L) ? num(L, 4) : '∞', x: Q.dead ? { t: 'rozbieżność', c: 'bad' } : num(L - P.lstar, 3), d: Number.isFinite(dist) ? num(dist, 3) : '∞' });
    bStep.disabled = bEp.disabled = over();
    const e3 = Q.ep[3]; chal.set(Q.B === 64 && !!e3 && e3[1] < 0.05, `porcja ${Q.B}${Q.B === 64 ? '' : ' (ustaw 64)'}, współczynnik uczenia ${num(Q.lr, 3)}, ${e3 ? 'nadwyżka po trzech epokach ' + num(e3[1], 3) : 'ukończone epoki: ' + Q.epoch + ' z 3'}.`);
  }
  const runner = Runner(step, () => SPEED[S.B] || 20, on => { bRun.textContent = on ? '❚❚ Pauza' : '▶ Uruchom'; });
  runner.onframe = draw;
  bC.onchange = v => { S.B = v; reset(); }; aS.oninput = v => { S.lr = v; reset(); }; shC.onchange = v => { S.shuffle = v; reset(); };
  root._live = () => ({ bsize: `$B=${S.B}$, czyli ${plN(Q.bat.length, 'krok', 'kroki', 'kroków')} w epoce`, alpha: `$\\alpha=${tn(S.lr, 3)}$`, nsamp: `$n=${N}$`, epoch: `ukończono ${Q.epoch} z ${MAXE}`, f: `$f(\\mathbf{w})=${tn(P.loss(Q.w), 4)}$`,
    fstar: `$f^{*}=${tn(P.lstar, 4)}$; nadwyżka $f-f^{*}=${tn(P.loss(Q.w) - P.lstar, 3)}$`, wvec: `$\\mathbf{w}=${tv(Q.w, 3)}$; rozwiązanie dokładne: $${tv(P.wstar, 3)}$`, norm: `odległość od rozwiązania dokładnego: $${tn(M.norm(M.sub(Q.w, P.wstar)), 3)}$` });

  const set = (B, lr, sh, go) => { runner.stop(); bC.set(B, false); aS.set(lr, false); shC.set(sh, false); S.B = B; S.lr = lr; S.shuffle = sh; reset(); if (go) runner.start(); };
  const run = (B, lr, sh = true) => PM.sgdRun(P, { batch: B, lr, epochs: MAXE, shuffle: sh, seed: 41 }).hist.map(v => v - P.lstar), tail = h => h.slice(-15).reduce((a, b) => a + b, 0) / 15;
  const h1 = run(1, 0.05), h16 = run(16, 0.05), hN = run(N, 0.05), h1s = run(1, 0.01), hN2 = run(N, 0.2), h16n = run(16, 0.05, false), ex = v => tn(v, 2);
  const missions = Missions('praktyka-porcje', [
    { t: 'Jedna epoka od środka', q: R`Ustaw porcję $16$ i kilka razy naciśnij „Krok”, a potem „Epoka”. Obserwuj pasek danych. **Zastanów się:** ile kroków składa się na jedną epokę? Co zmienia się na pasku po jej zakończeniu?`,
      acts: [['Porcja 16, od nowa', () => set(16, 0.05, true)]],
      a: R`Epoka to $${N}/16=25$ kroków: każdy korzysta z kolejnych $16$ próbek, aż wszystkie zostaną użyte dokładnie raz. Przed następną epoką próbki są tasowane, więc te same dane trafiają do innych porcji. Już po pierwszych kilku krokach przewidywania przesuwają się w stronę zielonej linii, choć model widział dopiero kilkadziesiąt próbek.` },
    { t: 'Ta sama praca, inna liczba kroków', q: R`Uruchom uczenie dla porcji obejmującej wszystkie dane, a potem dla porcji $16$, z tym samym współczynnikiem uczenia $\alpha=0.05$. **Zastanów się:** po ilu epokach każdy z przebiegów zbliża się do minimum? Przecież jedna epoka wymaga w obu przypadkach tyle samo obliczeń.`,
      acts: [[`Porcja ${N}`, () => set(N, 0.05, true, true)], ['Porcja 16', () => set(16, 0.05, true, true)]],
      a: R`Przy pełnej porcji jedna epoka to jeden krok: po $10$ epokach nadwyżka kosztu wynosi jeszcze $${ex(hN[10])}$, a po $${MAXE}$ epokach $${ex(hN[MAXE])}$. Przy porcji $16$ jedna epoka to $25$ kroków i już po dwóch epokach nadwyżka spada do $${ex(h16[2])}$. Gradient z $16$ próbek jest mniej dokładny, ale wystarcza, by wskazać dobry kierunek, a kroków jest dwadzieścia pięć razy więcej. Dlatego dla dużych zbiorów danych uczenie porcjami jest po prostu szybsze.` },
    { t: 'Szum porcji', q: R`Porównaj końcowe fragmenty krzywych dla porcji $1$, $16$ i pełnej. **Zastanów się:** dlaczego przy małej porcji koszt przestaje maleć i „drga”? Jak wpływa na to współczynnik uczenia?`,
      acts: [['Porównaj trzy rozmiary porcji', () => { set(16, 0.05, true); compare(); }], [R`Porcja 1, $\alpha=0.01$`, () => set(1, 0.01, true, true)]],
      a: R`W minimum gradient całego zbioru jest równy zeru, ale gradient pojedynczej porcji nie: każda porcja „ciągnie” wagi w swoją stronę. Punkt nie zatrzymuje się, tylko krąży wokół minimum. Średnia nadwyżka kosztu w ostatnich epokach wynosi około $${ex(tail(h1))}$ dla porcji $1$ i około $${ex(tail(h16))}$ dla porcji $16$; pełna porcja schodzi gładko, ale powoli. Zmniejszenie współczynnika uczenia do $0.01$ zacieśnia krążenie: dla porcji $1$ nadwyżka spada do około $${ex(tail(h1s))}$. W praktyce zaczyna się od większego współczynnika uczenia i zmniejsza się go w trakcie uczenia.` },
    { t: 'Za długi krok', q: R`Ustaw $\alpha=0.2$ i uruchom uczenie dla pełnej porcji, a potem dla porcji $1$. **Zastanów się:** dlaczego krok, który przyspiesza zwykłą metodę spadku gradientu, może zepsuć uczenie pojedynczymi próbkami?`,
      acts: [[`Porcja ${N}, $\\alpha=0.2$`, () => set(N, 0.2, true, true)], [R`Porcja 1, $\alpha=0.2$`, () => set(1, 0.2, true, true)], [R`Porcja 16, $\alpha=0.2$`, () => set(16, 0.2, true, true)]],
      a: R`Dla pełnej porcji $\alpha=0.2$ jest bezpieczne i bardzo skuteczne: po $20$ epokach nadwyżka wynosi $${ex(hN2[20])}$. Dla porcji $1$ koszt rośnie bez ograniczeń. Granica stabilności zależy od krzywizny funkcji, którą minimalizuje dany krok, a koszt pojedynczej próbki bywa znacznie bardziej stromy niż koszt uśredniony po całym zbiorze. Im mniejsza porcja, tym mniejszy musi być współczynnik uczenia.` },
    { t: 'Dane bez tasowania', q: R`Dane są zapisane w kolejności rosnącego wydatku energetycznego. Wyłącz tasowanie i uruchom uczenie z porcją $16$. Obserwuj pasek danych i wykres przewidywań w trakcie epoki. **Zastanów się:** co łączy próbki w jednej porcji i dlaczego szkodzi to uczeniu?`,
      acts: [['Porcja 16, bez tasowania', () => set(16, 0.05, false, true)], ['Porcja 16, z tasowaniem', () => set(16, 0.05, true, true)]],
      a: R`Bez tasowania każda porcja zawiera próbki o prawie tym samym wydatku energetycznym: najpierw same spokojne minuty, na końcu same intensywne. Taka porcja nie mówi nic o zależności od cech, więc model dopasowuje się kolejno do każdego wąskiego zakresu i zapomina poprzedni. Chmura przewidywań kołysze się w trakcie każdej epoki, a nadwyżka kosztu zatrzymuje się na poziomie około $${ex(h16n[MAXE])}$ zamiast $${ex(tail(h16))}$. Tasowanie sprawia, że każda porcja jest małym, losowym obrazem całego zbioru. To jedna linia programu, o której najłatwiej zapomnieć.` },
  ]);
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions);
  reset(false);
  return { el: root };
}

/* =====================================================================
   Part 4: many minima and multi-start (real smartwatch signal)
   ===================================================================== */
function PrMulti() {
  const DEMO = WISDM.demo, mag = r => Math.hypot(r[1], r[2], r[3]), CACHE = {};
  const prob = (who, act, T) => { const key = `${who}|${act}|${T}`; if (!CACHE[key]) { const w = DEMO[who][act].filter(r => r[0] < T), t = w.map(r => r[0]), y = w.map(mag); CACHE[key] = Object.assign(PM.freqProblem(t, y), { t, y, ymax: Math.max(...y) }); } return CACHE[key]; };
  const S = { who: 0, act: 'jog', T: 5, m: 1, seed: 1, starts: [1.6], manual: true };
  let P = prob(S.who, S.act, S.T), RES = null;
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-multi';
  prHead(root, 4, PRACTICE.parts[3].title);
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zegarek ma wyznaczyć rytm biegu: częstotliwość, z jaką powtarza się wstrząs przy każdym kroku. Do kilku sekund sygnału akcelerometru dopasowujemy sinusoidę

$$\hat{y}(t)=c+a\cos(2\pi x t)+b\sin(2\pi x t)$$

Niewiadomą jest częstotliwość $x$ w hercach. Dla ustalonego $x$ model zależy od $a$, $b$ i $c$ liniowo, więc ich najlepsze wartości wynikają wprost z układu równań normalnych. Koszt zależy wtedy już tylko od $x$: $f(x)=\frac{1}{n}\sum_i r_i^2$.

**Kłopot.** Funkcja $f(x)$ nie jest wypukła (non-convex): ma wiele dolin. Sinusoida o nieco innej częstotliwości też trafia w część wstrząsów, więc daje dołek, tylko płytszy. Optymalizator lokalny schodzi do dna tej doliny, w której zaczął. Zwraca minimum lokalne (local minimum), które nie musi być minimum globalnym (global minimum), i nie ma jak się o tym dowiedzieć.

**Recepta.** Strategia wielu startów (multi-start): wylosować $m$ punktów startowych w dozwolonym zakresie, z każdego uruchomić optymalizację lokalną i wybrać wynik o najmniejszym koszcie. Jeśli jeden losowy start trafia do właściwej doliny z prawdopodobieństwem $p$, to przynajmniej jeden z $m$ startów trafia tam z prawdopodobieństwem $1-(1-p)^m$.

**Zakres poszukiwań.** Częstotliwość ograniczamy do przedziału od $0.5$ do $5$ Hz. To ograniczenia pudełkowe (box bounds): najprostszy rodzaj ograniczeń, w którym każda zmienna ma dolną i górną granicę.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: prawdziwy zapis z zegarka</h3>
      <dl class="kvs"><div class="kv"><dt>Czujnik</dt><dd>akcelerometr, 20 Hz</dd></div><div class="kv"><dt>Sygnał</dt><dd>moduł przyspieszenia [g]</dd></div><div class="kv"><dt>Okno</dt><dd>3, 5 albo 10 sekund</dd></div></dl>
      <p class="note">Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. UCI Machine Learning Repository. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0. To te same zapisy, które pokazuje strona o uczeniu maszynowym.</p>
      <p class="note"><strong>Optymalizator lokalny na tej stronie</strong> schodzi z punktu startowego w dół, aż do dna doliny, i zatrzymuje się na granicy zakresu, jeśli dolina tam się kończy. Gotowe funkcje biblioteczne działają podobnie, choć dłuższym krokiem potrafią czasem przeskoczyć do sąsiedniej doliny.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const who = Chips({ label: 'Osoba', aria: 'osoba', value: 0, options: DEMO.map((d, i) => ({ v: i, label: d.name.replace(/ \(.*/, '') })) });
  const act = Chips({ label: 'Czynność', aria: 'czynność', value: 'jog', options: [{ v: 'jog', label: 'trucht' }, { v: 'walk', label: 'marsz' }] });
  const win = Chips({ label: 'Długość okna', aria: 'długość okna', value: 5, options: [{ v: 3, label: '3 s' }, { v: 5, label: '5 s' }, { v: 10, label: '10 s' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Sygnał</h3>'; c1.append(who.el, act.el, win.el);
  const mS = Slider({ label: R`Liczba startów $m$`, aria: 'liczba startów', min: 1, max: 60, step: 1, value: 1 });
  const bDraw = Btn('Losuj starty', 'pri', () => { S.seed++; random(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Punkty startowe</h3>'; c2.append(mS.el, bDraw);
  c2.append(el('small', 'fix3', 'Pojedynczy punkt startowy można też wskazać kliknięciem na wykresie kosztu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pF = new Plot({ ratio: '1 / 0.5', xlabel: R`x\ [\text{Hz}]`, ylabel: 'f(x)', aria: 'Koszt dopasowania sinusoidy w funkcji jej częstotliwości, z punktami startowymi i znalezionymi minimami' });
  const pS = new Plot({ ratio: '1 / 0.3', xlabel: R`t\ [\text{s}]`, ylabel: R`\lVert\mathbf{a}\rVert\ \text{[g]}`, aria: 'Sygnał akcelerometru i sinusoida o najlepszej znalezionej częstotliwości' });
  const fCard = plotCard('Koszt w funkcji częstotliwości <small>kliknij, aby wybrać punkt startowy</small>', pF,
    legend([['line', C.black, R`koszt $f(x)$`], ['ring', C.ink2, 'punkty startowe'], ['dot', C.red, 'znalezione minima lokalne'], ['star', C.green, 'najlepszy wynik'], ['sq', C.greenT2, 'dolina minimum globalnego']]));
  fCard.append(el('p', 'note', 'Liczba pod minimum mówi, ile startów w nim zakończyło pracę. Oś pionowa nie zaczyna się od zera, aby płytkie doliny były widoczne. Zielone tło to basen przyciągania minimum globalnego: tylko start z tego zakresu daje właściwy wynik.'));
  const sCard = plotCard('Sygnał i dopasowana sinusoida', pS, legend([['line', C.black, 'moduł przyspieszenia'], ['line', C.green, 'sinusoida o najlepszej znalezionej częstotliwości']]));
  const stats = Stats([['x', R`Najlepszy wynik $x^{*}$`, 'xstar'], ['c', 'W przeliczeniu na minutę', null], ['f', R`Koszt $f(x^{*})$`, 'f'], ['g', 'Czy to minimum globalne', null], ['d', 'Różne znalezione minima', null], ['p', R`Szansa sukcesu: jeden start | $m$ startów`, 'phit']]);
  const chal = Challenge('praktyka-minima', R`Ustaw najmniejszą liczbę startów $m$, przy której szansa znalezienia minimum globalnego wynosi co najmniej $95\%$. Skorzystaj ze wzoru $1-(1-p)^m$ i szansy jednego startu $p$ podanej pod wykresami.`);
  main.append(status, fCard, sCard, stats.el, chal.el); lab.append(side, main);

  function random() { const g = M.rng(900 + S.seed); S.starts = Array.from({ length: S.m }, () => P.lo + (P.hi - P.lo) * g.u()); S.manual = false; draw(); }
  function draw() {
    const runs = S.starts.map(x0 => ({ x0, f0: P.cost(x0), m: P.local(x0) })), found = new Map();
    for (const r of runs) found.set(r.m, (found.get(r.m) || 0) + 1);
    const best = [...found.keys()].reduce((a, b) => (b.f < a.f ? b : a)), glob = best === P.best, top = Math.max(...P.fs) * 1.1, bot = Math.max(0, P.best.f - 0.14 * (top - P.best.f));
    RES = { best, glob, n: found.size };
    pF.setView(P.lo, P.hi, bot, top);
    pF.draw = q => {
      const c = q.c; c.fillStyle = C.greenT2; c.globalAlpha = 0.6; c.fillRect(q.X(P.best.lo), q.Y(top), q.X(P.best.hi) - q.X(P.best.lo), q.Y(bot) - q.Y(top)); c.globalAlpha = 1;
      q.path(P.xs.map((x, i) => [x, P.fs[i]]), { color: C.black, width: 1.8 });
      for (const r of runs) { const ok = r.m === P.best; q.arrow(r.x0, r.f0, r.m.x, r.m.f, { color: ok ? C.green : C.red, width: 1.3, alpha: runs.length > 12 ? 0.45 : 0.8, head: 7 }); }
      q.dots(runs.map(r => [r.x0, r.f0]), { fill: '#fff', stroke: C.ink2, color: C.ink2, r: 4, lw: 1.6 });
      for (const [m, k] of found) { if (m !== best) q.dots([[m.x, m.f]], { color: C.red, r: 4.5, stroke: '#fff', lw: 1.2 }); if (runs.length > 1) q.label(m.x, m.f, [[String(k), 'b']], { align: 'center', dy: 15, size: 14, color: m === P.best ? C.greenD : C.red }); }
      q.star(best.x, best.f, { color: glob ? C.green : C.red, r: 8 });
    };
    pF.render();
    const cf = P.fit(best.x);
    pS.setView(0, S.T, 0, Math.ceil(P.ymax * 2.2) / 2);
    pS.draw = q => { q.path(P.t.map((t, i) => [t, P.y[i]]), { color: C.black, width: 1.3 }); q.fn(t => cf[0] + cf[1] * Math.cos(2 * Math.PI * best.x * t) + cf[2] * Math.sin(2 * Math.PI * best.x * t), { color: glob ? C.green : C.red, width: 2.4, n: 400 }); };
    pS.render();
    const p = P.best.share, pm = 1 - (1 - p) ** S.starts.length;
    stats.set({ x: num(best.x, 3) + ' Hz', c: num(60 * best.x, 3) + ' cykli/min', f: num(best.f, 3), g: glob ? { t: 'tak', c: 'good' } : { t: 'nie, lokalne', c: 'bad' }, d: `${found.size} z ${P.mins.length}`, p: `${pct(p)} | ${pct(pm)}` });
    const mm = S.starts.length, before = 1 - (1 - p) ** (mm - 1);
    chal.set(pm >= 0.95 && before < 0.95, `${plN(mm, 'start', 'starty', 'startów')}, szansa ${pct(pm)}${pm >= 0.95 && before >= 0.95 ? ': wystarczy, ale da się mniejszą liczbą startów' : ''}.`);
    status.className = 'status';
    status.textContent = runs.length === 1 ? `Start z ${num(runs[0].x0, 3)} Hz: optymalizator zszedł do ${num(best.x, 3)} Hz. ${glob ? 'To minimum globalne.' : 'To minimum lokalne: sinusoida o tej częstotliwości słabo pasuje do sygnału, ale optymalizator tego nie wie.'}`
      : `Liczba startów: ${runs.length}. Liczba różnych minimów, w których zakończyły pracę: ${found.size}. Najlepsze z nich ${glob ? 'jest minimum globalnym' : 'nie jest minimum globalnym: żaden start nie trafił do zielonego zakresu'}.`;
  }
  const change = () => { P = prob(S.who, S.act, S.T); if (S.manual) draw(); else random(); };
  who.onchange = v => { S.who = v; change(); }; act.onchange = v => { S.act = v; change(); }; win.onchange = v => { S.T = v; change(); };
  mS.oninput = v => { S.m = v; random(); };
  pF.pickable(x => { S.starts = [Math.max(P.lo, Math.min(P.hi, x))]; S.manual = true; S.m = 1; mS.set(1, false); draw(); });
  root._live = () => ({ freqx: `najlepszy znaleziony wynik: $x=${tn(RES.best.x, 4)}$ Hz`, xstar: `najlepszy znaleziony wynik: $${tn(RES.best.x, 4)}$ Hz; minimum globalne: $${tn(P.best.x, 4)}$ Hz`, f: `w najlepszym znalezionym punkcie: $${tn(RES.best.f, 3)}$; w minimum globalnym: $${tn(P.best.f, 3)}$`,
    nstart: `$m=${S.starts.length}$`, phit: `$p=${tn(P.best.share, 3)}$; dla $m=${S.starts.length}$: $1-(1-p)^m=${tn(1 - (1 - P.best.share) ** S.starts.length, 3)}$`, nmeas: `$n=${P.n}$ próbek w oknie`, twin: `okno ma ${S.T} s`,
    amp: (() => { const c = P.fit(RES.best.x); return `dla najlepszej znalezionej częstotliwości: $c=${tn(c[0], 3)}$, $a=${tn(c[1], 3)}$, $b=${tn(c[2], 3)}$`; })() });

  const setSig = (w, a, T) => { who.set(w, false); act.set(a, false); win.set(T, false); S.who = w; S.act = a; S.T = T; P = prob(w, a, T); };
  const one = x0 => { S.starts = [x0]; S.manual = true; S.m = 1; mS.set(1, false); draw(); }, many = m => { S.m = m; mS.set(m, false); S.seed++; random(); };
  const J5 = prob(0, 'jog', 5), J3 = prob(0, 'jog', 3), J10 = prob(0, 'jog', 10), W5 = prob(0, 'walk', 5), need = p => Math.ceil(Math.log(0.1) / Math.log(1 - p)), pm = (p, m) => pct(1 - (1 - p) ** m);
  const w2 = [...W5.mins].sort((a, b) => a.f - b.f)[1];
  const missions = Missions('praktyka-minima', [
    { t: 'Jeden start, różne wyniki', q: R`Wybierz trucht osoby A i okno 5 s. Klikaj w różnych miejscach wykresu kosztu albo użyj przycisków. **Zastanów się:** po czym optymalizator mógłby poznać, że utknął w minimum lokalnym? Jak wygląda wtedy dopasowana sinusoida?`,
      acts: [['Start z 1.6 Hz', () => { setSig(0, 'jog', 5); one(1.6); }], ['Start z 2.6 Hz', () => { setSig(0, 'jog', 5); one(2.6); }], ['Start z 4.0 Hz', () => { setSig(0, 'jog', 5); one(4.0); }]],
      a: R`Po niczym. Na dnie każdej doliny pochodna jest równa zeru i każdy krok w bok zwiększa koszt, więc z punktu widzenia metody lokalnej zadanie jest rozwiązane. Różnicę widać dopiero po porównaniu wyników: minimum globalne leży przy $${tn(J5.best.x, 3)}$ Hz i ma koszt $${tn(J5.best.f, 3)}$, a minima lokalne mają koszt około dwukrotnie większy. Sinusoida z minimum lokalnego jest prawie płaska albo rozmija się z wstrząsami sygnału. Funkcja ma tu ${plN(J5.mins.length, 'minimum', 'minima', 'minimów')}, a wynik zależy wyłącznie od tego, gdzie zaczęto.` },
    { t: 'Ile startów potrzeba', q: R`Ustaw kilka startów i losuj je wielokrotnie, a potem zwiększ ich liczbę. **Zastanów się:** jak często $5$ startów znajduje minimum globalne? Ilu startów potrzeba, aby udawało się to w dziewięciu próbach na dziesięć?`,
      acts: [['5 startów', () => { setSig(0, 'jog', 5); many(5); }], ['25 startów', () => { setSig(0, 'jog', 5); many(25); }], ['60 startów', () => { setSig(0, 'jog', 5); many(60); }]],
      a: R`Dolina minimum globalnego zajmuje $${pct(J5.best.share)}$ zakresu poszukiwań, więc tyle wynosi szansa jednego startu. Dla $5$ startów szansa sukcesu to $${pm(J5.best.share, 5)}$, dla $25$ już $${pm(J5.best.share, 25)}$, a dla $60$ aż $${pm(J5.best.share, 60)}$. Poziom $90\%$ wymaga ${need(J5.best.share)} startów lub więcej. Każdy start to jedna pełna optymalizacja, więc pewność kosztuje. W prawdziwym zadaniu szerokości doliny nie znamy, dlatego liczbę startów dobiera się z zapasem i sprawdza, czy najlepszy wynik powtarza się w kilku z nich.` },
    { t: 'Dłuższe okno, węższe doliny', q: R`Zmieniaj długość okna przy tej samej liczbie startów. **Zastanów się:** więcej danych powinno ułatwiać zadanie. Czy ułatwia je także optymalizatorowi?`,
      acts: [['Okno 3 s, 25 startów', () => { setSig(0, 'jog', 3); many(25); }], ['Okno 10 s, 25 startów', () => { setSig(0, 'jog', 10); many(25); }]],
      a: R`Dłuższe okno wyznacza częstotliwość dokładniej: minimum globalne jest ostrzejsze. Ale dolin przybywa i są węższe: dla okna 3 s funkcja ma ${plN(J3.mins.length, 'minimum', 'minima', 'minimów')}, a dolina globalna zajmuje $${pct(J3.best.share)}$ zakresu; dla 10 s liczba minimów rośnie do ${J10.mins.length}, a dolina zajmuje tylko $${pct(J10.best.share)}$. Poziom $90\%$ wymaga wtedy co najmniej ${plN(need(J3.best.share), 'start', 'starty', 'startów')} dla krótszego okna i ${plN(need(J10.best.share), 'start', 'starty', 'startów')} dla dłuższego. Lepsze dane dają lepszą odpowiedź, ale trudniejsze poszukiwanie.` },
    { t: 'Start przy granicy zakresu', q: R`Wskaż punkt startowy tuż przy lewej albo prawej krawędzi wykresu. **Zastanów się:** gdzie kończy pracę optymalizator, gdy dolina wychodzi poza dozwolony zakres? Po co w ogóle ograniczać częstotliwość?`,
      acts: [['Start z 0.55 Hz', () => { setSig(0, 'jog', 5); one(0.55); }], ['Start z 4.95 Hz', () => { setSig(0, 'jog', 5); one(4.95); }]],
      a: R`Jeśli koszt maleje aż do granicy, optymalizator zatrzymuje się na niej. Taki wynik nie jest dnem doliny: pochodna nie jest tam równa zeru, a rozwiązanie leży na brzegu tylko dlatego, że dalej iść nie wolno. Wynik na granicy zakresu jest zawsze sygnałem ostrzegawczym. Ograniczenia są jednak potrzebne: wykluczają odpowiedzi bez sensu fizycznego (nikt nie stawia dziesięciu kroków na sekundę), a bez dolnej granicy sinusoida o bardzo małej częstotliwości dopasowywałaby powolne zmiany poziomu sygnału zamiast rytmu kroków.` },
    { t: 'Najgłębsza dolina a właściwa odpowiedź', q: R`Wybierz marsz osoby A, okno 5 s i 40 startów. **Zastanów się:** minimum globalne wypada poniżej $1$ Hz. Czy ta osoba naprawdę stawia mniej niż jeden krok na sekundę?`,
      acts: [['Marsz, 40 startów', () => { setSig(0, 'walk', 5); many(40); }]],
      a: R`Nie. Minimum globalne przy $${tn(W5.best.x, 3)}$ Hz odpowiada wymachowi ręki, który powtarza się raz na dwa kroki. Rytm kroków to sąsiednie minimum przy $${tn(w2.x, 3)}$ Hz, tylko nieznacznie płytsze (koszt $${tn(w2.f, 3)}$ wobec $${tn(W5.best.f, 3)}$). Optymalizacja odpowiada dokładnie na to pytanie, które zapisano w funkcji kosztu: „jaka pojedyncza sinusoida najlepiej pasuje do sygnału”. Czy jest to odpowiedź na pytanie praktyczne, musi ocenić człowiek. Znalezienie minimum globalnego nie zwalnia z myślenia o modelu.` },
  ]);
  const next = el('div', '', box('nb', 'A gdyby po prostu sprawdzić wszystkie wartości?', R`Dla jednej niewiadomej to dobry pomysł: wystarczy obliczyć koszt w kilkuset punktach i wybrać najmniejszy. Tak powstał wykres na tej stronie. Przy dziesięciu niewiadomych siatka o stu wartościach na każdą z nich miałaby $100^{10}$ punktów. Dlatego w zadaniach wielowymiarowych łączy się losowe punkty startowe z szybką metodą lokalną. Koszt uczenia sieci neuronowej też ma bardzo wiele minimów lokalnych; tam pomaga szum stochastycznego spadku gradientu z części 3, który wytrąca punkt z płytkich dolin.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  draw();
  return { el: root };
}

/* =====================================================================
   Part 5: evaluating a classifier (real smartwatch data, people not seen in training)
   ===================================================================== */
function PrClf() {
  const TR = WISDM.train, TE = WISDM.test, YT = TE.map(r => r[4]), NAMES = ['odchylenie standardowe', 'rozstęp', 'częstotliwość dominująca', 'średnia'];
  const MODELS = [{ cols: [3], label: 'średnia' }, { cols: [1], label: 'rozstęp' }, { cols: [0, 1, 2, 3], label: 'cztery cechy' }], LAMS = [0, 0.01, 0.1, 1], FITS = {};
  const get = (mi, lam) => { const key = mi + '|' + lam; if (!FITS[key]) { const m = PM.logistic(TR, MODELS[mi].cols, lam), p = m.prob(TE); FITS[key] = { w: m.w, p, roc: PM.roc(p, YT) }; } return FITS[key]; };
  const S = { mi: 0, lam: 0, thr: 0.5 };
  const NP = YT.filter(Boolean).length, NN = YT.length - NP;
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-clf';
  prHead(root, 5, PRACTICE.parts[4].title);
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zegarek ma sam włączać zapis treningu, gdy wykryje bieg. Klasyfikator ze strony o uczeniu maszynowym dla każdego 5-sekundowego okna oblicza wynik liniowy $z$ (wyraz wolny plus cechy pomnożone przez wagi) i zamienia go na prawdopodobieństwo biegu $p=\sigma(z)$. Zegarek zgłasza bieg, gdy $p$ osiąga próg decyzji $p_{\text{próg}}$.

**Dwa rodzaje błędów.** Fałszywy alarm (false positive): marsz uznany za bieg, zegarek zaczyna zapis podczas spaceru. Przeoczenie (false negative): bieg uznany za marsz, trening nie zostaje zapisany. Przesuwanie progu zamienia jeden rodzaj błędu na drugi. Wszystkie cztery możliwości zbiera [[confm|macierz pomyłek]] (confusion matrix).

**Dwie miary.** [[tpr|Czułość]] (sensitivity) to odsetek okien biegu, które model wykrył. [[fpr|Odsetek fałszywych alarmów]] to część okien marszu uznanych za bieg. Trafność (accuracy) łączy oba rodzaje błędów w jedną liczbę i przez to ukrywa, który z nich dominuje.

**Wszystkie progi naraz.** Krzywa ROC pokazuje czułość i odsetek fałszywych alarmów dla każdego progu. Pole pod nią, [[auc|AUC]], ocenia model niezależnie od wyboru progu.

**To samo w medycynie.** W teście diagnostycznym przeoczenie to niewykryta choroba, a fałszywy alarm to zdrowa osoba skierowana na dalsze badania. Analiza jest identyczna, zmienia się tylko cena każdego błędu.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: prawdziwe pomiary</h3>
      <dl class="kvs"><div class="kv"><dt>Dane uczące</dt><dd>${TR.length} okien, ${WISDM.people[0]} osoby</dd></div><div class="kv"><dt>Dane testowe</dt><dd>${TE.length} okien, ${WISDM.people[1]} innych osób</dd></div><div class="kv"><dt>Okna biegu w teście</dt><dd>${NP}</dd></div><div class="kv"><dt>Okna marszu w teście</dt><dd>${NN}</dd></div></dl>
      <p class="note">Wszystkie liczby na tej stronie dotyczą danych testowych, czyli osób, których model nie widział podczas uczenia. Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0.</p>
      <p class="note"><strong>Koszt z karą.</strong> Model uczony jest przez minimalizację entropii krzyżowej, do której dodano karę z części 2: ${K(R`\lambda\lVert\mathbf{w}\rVert^2`)}, bez wyrazu wolnego.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const mC = Chips({ label: 'Cechy modelu', aria: 'cechy modelu', value: 0, options: MODELS.map((m, i) => ({ v: i, label: m.label })) });
  const lC = Chips({ label: R`Kara $\lambda$`, aria: 'współczynnik regularyzacji', value: 0, options: LAMS.map(l => ({ v: l, label: String(l) })) });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Model</h3>'; c1.append(mC.el, lC.el);
  const wBox = el('div', 'pr-w'); c1.append(wBox);
  const tS = Slider({ label: R`Próg decyzji $p_{\text{próg}}$`, aria: 'próg decyzji', min: 0.01, max: 0.99, step: 0.01, value: 0.5 });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Decyzja</h3>'; c2.append(tS.el);
  c2.append(el('small', 'fix3', 'Próg można też ustawić kliknięciem albo przeciągnięciem na wykresie wyników modelu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pH = new Plot({ xlabel: 'p', aria: 'Prawdopodobieństwo biegu przypisane przez model oknom testowym, osobno dla marszu i biegu, z progiem decyzji', yticks: [] });
  const pR = new Plot({ equal: true, xlabel: R`\text{odsetek fałszywych alarmów}`, ylabel: R`\text{czułość}`, aria: 'Krzywa ROC z punktem odpowiadającym bieżącemu progowi' });
  const hCard = plotCard('Wyniki modelu dla okien testowych <small>kliknij, aby ustawić próg</small>', pH,
    legend([['dot', C.red, 'okna biegu (u góry)'], ['dot', C.ink3, 'okna marszu (u dołu)'], ['line', C.black, 'próg decyzji'], ['ring', C.black, 'błędne decyzje']]));
  hCard.append(el('p', 'note', 'Na prawo od progu model zgłasza bieg. Punkty rozsunięto w pionie, aby się nie zasłaniały.'));
  const rCard = plotCard('Krzywa ROC', pR, legend([['line', C.green, 'wybrany model'], ['line', C.ghost, 'pozostałe modele'], ['dash', C.ink3, 'zgadywanie losowe'], ['dot', C.black, 'bieżący próg']]));
  rCard.append(el('p', 'note', 'Lewy górny róg oznacza model idealny: wszystkie biegi wykryte, żadnego fałszywego alarmu.'));
  const plots = el('div', 'plots'); plots.append(hCard, rCard);
  const cm = el('section', 'card');
  cm.innerHTML = `<h3 class="card-h">Macierz pomyłek dla bieżącego progu</h3><div class="tblw"><table class="cm"><thead><tr><th></th><th>Model zgłasza: bieg</th><th>Model zgłasza: marsz</th></tr></thead><tbody>
    <tr><th>W rzeczywistości: bieg</th><td class="ok"><b data-k="tp"></b><span>wykryte biegi (TP)</span></td><td class="err"><b data-k="fn"></b><span>przeoczenia (FN)</span></td></tr>
    <tr><th>W rzeczywistości: marsz</th><td class="err"><b data-k="fp"></b><span>fałszywe alarmy (FP)</span></td><td class="ok"><b data-k="tn"></b><span>poprawnie rozpoznane marsze (TN)</span></td></tr></tbody></table></div>`;
  const stats = Stats([['tpr', 'Czułość', 'tpr'], ['fpr', 'Odsetek fałszywych alarmów', 'fpr'], ['spec', 'Swoistość', 'fpr'], ['acc', 'Trafność', 'accur'], ['prec', 'Zgłoszenia biegu, które są biegiem', null], ['auc', 'Pole pod krzywą ROC (AUC)', 'auc']]);
  const chal = Challenge('praktyka-klasyfikator', R`Ten sam schemat ma posłużyć w badaniu przesiewowym, w którym nie wolno przeoczyć ani jednego przypadku. Dobierz cechy modelu, karę i próg tak, aby model wykrył wszystkie $${NP}$ okna biegu i podniósł najwyżej $35$ fałszywych alarmów.`);
  main.append(status, plots, cm, stats.el, chal.el); lab.append(side, main);

  const jit = i => ((i * 2654435761 >>> 0) % 1000) / 1000, YJ = YT.map((y, i) => (y ? 0.55 + 0.32 * jit(i) : 0.06 + 0.36 * jit(i)));
  function draw() {
    const F = get(S.mi, S.lam), c = PM.confusion(F.p, YT, S.thr), pts = F.p.map((p, i) => [p, YJ[i]]);
    pH.setView(-0.02, 1.02, 0, 1);
    pH.draw = q => {
      const g = q.c; g.fillStyle = C.greyT; g.fillRect(q.X(S.thr), q.Y(1), q.X(1.02) - q.X(S.thr), q.Y(0) - q.Y(1));
      q.hline(0.5, { color: C.line2 });
      q.dots(pts.filter((_, i) => !YT[i]), { color: C.ink3, r: 2.6, alpha: 0.6 }); q.dots(pts.filter((_, i) => YT[i]), { color: C.red, r: 2.6, alpha: 0.6 });
      q.dots(pts.filter((_, i) => (F.p[i] >= S.thr) !== !!YT[i]), { fill: null, stroke: C.black, color: C.black, r: 5, lw: 1.5 });
      q.vline(S.thr, { color: C.black, width: 2.2 });
      q.label(S.thr, 0.985, [['model zgłasza bieg →', 'b']], { dx: 8, size: 14 }); q.label(S.thr, 0.985, [['← model zgłasza marsz', 'b']], { dx: -8, align: 'right', size: 14 });
    };
    pH.render();
    pR.setView(-0.03, 1.03, -0.03, 1.03);
    pR.draw = q => {
      q.seg(0, 0, 1, 1, { dash: [5, 4], color: C.ink3, width: 1.4 });
      MODELS.forEach((m, i) => { if (i !== S.mi) q.path(get(i, S.lam).roc.pts, { color: C.ghost, width: 1.5 }); });
      q.path(F.roc.pts, { color: C.green, width: 2.6 }); q.dots([[c.fpr, c.tpr]], { color: C.black, r: 6, stroke: '#fff', lw: 1.5 });
    };
    pR.render();
    for (const k of ['tp', 'fn', 'fp', 'tn']) cm.querySelector(`[data-k=${k}]`).textContent = c[k];
    stats.set({ tpr: pct(c.tpr), fpr: pct(c.fpr), spec: pct(1 - c.fpr), acc: pct(c.acc), prec: Number.isFinite(c.prec) ? pct(c.prec) : '—', auc: num(F.roc.auc, 4) });
    wBox.innerHTML = `<span class="pr-wt">Wagi po uczeniu</span><dl class="pr-wl">${MODELS[2].cols.map(k => { const j = MODELS[S.mi].cols.indexOf(k); return `<div><dt>${NAMES[k]}</dt><dd>${j < 0 ? '—' : num(F.w[j + 1], 3)}</dd></div>`; }).join('')}<div><dt>wyraz wolny</dt><dd>${num(F.w[0], 3)}</dd></div></dl>`;
    chal.set(c.fn === 0 && c.fp <= 35, `przeoczenia: ${c.fn}, fałszywe alarmy: ${c.fp}.`);
    status.textContent = `Przy progu ${num(S.thr, 2)} model wykrywa ${c.tp} z ${NP} okien biegu i podnosi ${plN(c.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')} na ${NN} okien marszu.`;
  }
  mC.onchange = v => { S.mi = v; draw(); }; lC.onchange = v => { S.lam = v; draw(); }; tS.oninput = v => { S.thr = v; draw(); };
  pH.pickable(x => { tS.set(Math.round(Math.max(0.01, Math.min(0.99, x)) * 100) / 100); });
  root._live = () => { const F = get(S.mi, S.lam), c = PM.confusion(F.p, YT, S.thr); return { thr: `$p_{\\text{próg}}=${tn(S.thr, 2)}$`, confm: `TP = ${c.tp}, FP = ${c.fp}, FN = ${c.fn}, TN = ${c.tn}`, tpr: `${c.tp} z ${NP}, czyli ${pct(c.tpr)}`, fpr: `${c.fp} z ${NN}, czyli ${pct(c.fpr)}; swoistość: ${pct(1 - c.fpr)}`,
    auc: `wybrany model: ${num(F.roc.auc, 4)}`, accur: `dane testowe: ${pct(c.acc)}`, ridgelam: `$\\lambda=${S.lam}$`, nsamp: `$n=${TR.length}$ okien uczących`, wcoef: `wagi cech: $${tv(F.w.slice(1), 3)}$`, icept: `$b=${tn(F.w[0], 3)}$` }; };

  // ---------- numerically stable logistic function
  const sg = el('section', 'card pr-sig');
  sg.innerHTML = `<h3 class="pipe-h">Funkcja logistyczna, która nie zawodzi dla dużych liczb</h3><div class="pr-sig-in"><div class="prose">${md(R`Wzór $\sigma(z)=\dfrac{1}{1+e^{-z}}$ jest poprawny matematycznie, ale w arytmetyce zmiennoprzecinkowej zawodzi. Liczby podwójnej precyzji kończą się w okolicy $10^{308}$, więc $e^{710}$ jest już nieskończonością. Dla dużego ujemnego $z$ wyrażenie $e^{-z}$ przepełnia zakres (overflow).

Równoważny wzór $\sigma(z)=\dfrac{e^{z}}{1+e^{z}}$ ma ten sam kłopot dla dużego dodatniego $z$, a wtedy wynikiem jest iloraz dwóch nieskończoności, czyli wartość nieokreślona (NaN).

**Rozwiązanie.** Dla $z\ge 0$ stosuje się pierwszy wzór, a dla $z<0$ drugi. Funkcja wykładnicza dostaje wtedy zawsze argument niedodatni i nigdy nie przepełnia zakresu.

**Druga pułapka.** Entropia krzyżowa zawiera $\ln p$. Gdy model jest całkowicie pewny i się myli, $p$ zaokrągla się do zera, a $\ln 0=-\infty$. Dlatego do argumentu logarytmu dodaje się bardzo małą stałą.`)}</div><div class="pr-sig-demo"></div></div>`;
  const zS = Slider({ label: R`Wynik liniowy $z$`, aria: 'wynik liniowy z', min: -800, max: 800, step: 10, value: -800 });
  const zt = el('div', 'tblw'), demo = sg.querySelector('.pr-sig-demo'); demo.append(zS.el, zt);
  demo.append(el('p', 'note', 'Wartości obliczono w tej przeglądarce, w tej samej arytmetyce podwójnej precyzji, której używa Python. Biblioteka NumPy przy przepełnieniu dodatkowo wypisuje ostrzeżenie (<code>overflow encountered in exp</code>).'));
  const fx = v => (Number.isNaN(v) ? { t: 'NaN', bad: true } : !Number.isFinite(v) ? { t: v > 0 ? '∞' : '−∞', bad: true } : { t: num(v, 5), bad: false });
  function drawZ() {
    const z = zS.value, en = Math.exp(-z), ep = Math.exp(z), a = 1 / (1 + en), b = ep / (1 + ep), s = PM.sigmoid(z), cell = (v, res) => { const f = fx(v); return `<td class="${f.bad || (res && Number.isNaN(v)) ? 'bad' : ''}">${f.t}</td>`; };
    zt.innerHTML = `<table class="tbl fixedt pr-zt"><thead><tr><th>Wzór</th><th>Funkcja wykładnicza</th><th>Wynik</th></tr></thead><tbody>
      <tr><td>${K(R`\dfrac{1}{1+e^{-z}}`)}</td>${cell(en)}${cell(a, true)}</tr><tr><td>${K(R`\dfrac{e^{z}}{1+e^{z}}`)}</td>${cell(ep)}${cell(b, true)}</tr>
      <tr class="hl"><td>wersja stabilna</td>${cell(z >= 0 ? en : ep)}${cell(s, true)}</tr><tr><td>kara ${K(R`-\ln p`)} dla etykiety 1</td><td></td>${cell(-Math.log(s), true)}</tr></tbody></table>`;
  }
  zS.oninput = drawZ;

  const setM = (mi, lam, thr) => { mC.set(mi, false); lC.set(lam, false); S.mi = mi; S.lam = lam; tS.set(thr); };
  const F0 = get(0, 0), cA = PM.confusion(F0.p, YT, 0.5), cB = PM.confusion(F0.p, YT, 0.2), cC = PM.confusion(F0.p, YT, 0.8), A0 = get(2, 0), A1 = get(2, 0.01), aucs = MODELS.map((m, i) => `${m.label}: $${tn(get(i, 0).roc.auc, 3)}$`).join('; ');
  const missions = Missions('praktyka-klasyfikator', [
    { t: 'Przesuń próg', q: R`Wybierz model z jedną cechą, „średnia”, i przesuwaj próg decyzji. **Zastanów się:** których błędów przybywa, gdy próg maleje, a których, gdy rośnie? Czy istnieje próg, przy którym znikają oba rodzaje błędów?`,
      acts: [['Próg 0.5', () => setM(0, 0, 0.5)], ['Próg 0.2', () => setM(0, 0, 0.2)], ['Próg 0.8', () => setM(0, 0, 0.8)]],
      a: R`Przy progu $0.5$ model wykrywa ${cA.tp} z ${NP} biegów i podnosi ${plN(cA.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}. Po obniżeniu progu do $0.2$ liczba wykrytych biegów rośnie do ${cB.tp}, ale liczba fałszywych alarmów do ${cB.fp}. Podwyższenie do $0.8$ zmniejsza liczbę alarmów do ${cC.fp}, lecz liczba przeoczonych biegów rośnie do ${cC.fn}. Zakresy wyników obu klas nachodzą na siebie, więc żaden próg nie usuwa obu rodzajów błędów naraz: można tylko wybrać, których ma być mniej.` },
    { t: 'Jaki próg do jakiego zastosowania', q: R`Rozważ dwa zastosowania tego samego modelu. W pierwszym zegarek sam zaczyna zapis treningu. W drugim ten sam schemat służy do badania przesiewowego, w którym „bieg” oznacza podejrzenie choroby. **Zastanów się:** w którą stronę przesunąć próg w każdym z nich?`,
      acts: [['Mało fałszywych alarmów', () => setM(0, 0, 0.8)], ['Wysoka czułość', () => setM(0, 0, 0.2)]],
      a: R`Zegarek, który co chwilę zaczyna zapis podczas spaceru, szybko zostanie wyłączony, więc tam warto ograniczać fałszywe alarmy wyższym progiem, godząc się na utratę początku części treningów. W badaniu przesiewowym przeoczenie choroby jest znacznie groźniejsze niż skierowanie zdrowej osoby na dodatkowe badanie, więc próg się obniża i dąży do wysokiej czułości. Próg nie jest własnością modelu, tylko decyzją o tym, ile kosztuje każdy z błędów. Model pozostaje ten sam.` },
    { t: 'Krzywa ROC i porównanie modeli', q: R`Przesuwaj próg i obserwuj czarny punkt na krzywej ROC. Potem przełączaj cechy modelu. **Zastanów się:** co zmienia próg, a co zmiana modelu? Który model jest najlepszy niezależnie od progu?`,
      acts: MODELS.map((m, i) => [m.label, () => setM(i, 0, 0.5)]),
      a: R`Próg przesuwa punkt wzdłuż krzywej: w prawo i w górę, gdy maleje. Sama krzywa się nie zmienia, bo opisuje model, a nie decyzję. Lepszy model ma krzywą bliżej lewego górnego rogu, czyli większe pole pod nią. Pola AUC dla trzech modeli: ${aucs}. Liczba ta jest prawdopodobieństwem, że losowo wybrane okno biegu dostanie wyższy wynik niż losowo wybrane okno marszu. Zależy tylko od uporządkowania wyników, dlatego służy do porównywania modeli i do wyboru hiperparametrów, zanim ktokolwiek ustali próg.` },
    { t: 'Współliniowe cechy w klasyfikatorze', q: R`Wybierz model z czterema cechami i porównaj wagi po uczeniu bez kary i z karą $\lambda=0.01$. Odchylenie standardowe i rozstęp są silnie skorelowane (współczynnik korelacji $0.93$). **Zastanów się:** co dzieje się z ich wagami? Jak zmienia się pole AUC na nowych osobach?`,
      acts: [[R`Cztery cechy, $\lambda=0$`, () => setM(2, 0, 0.5)], [R`Cztery cechy, $\lambda=0.01$`, () => setM(2, 0.01, 0.5)], [R`Cztery cechy, $\lambda=1$`, () => setM(2, 1, 0.5)]],
      a: R`Bez kary wagi dwóch skorelowanych cech wynoszą $${tn(A0.w[1], 3)}$ i $${tn(A0.w[2], 3)}$: są duże i mają przeciwne znaki, dokładnie jak w długiej dolinie z części 2. Model twierdzi, że większy rozstęp przyspieszenia przemawia za marszem, co nie ma sensu. Z karą $\lambda=0.01$ wagi maleją do $${tn(A1.w[1], 3)}$ i $${tn(A1.w[2], 3)}$, a pole AUC na nowych osobach rośnie z $${tn(A0.roc.auc, 4)}$ do $${tn(A1.roc.auc, 4)}$. Zbyt silna kara spłaszcza z kolei wszystkie prawdopodobieństwa w stronę $0.5$: uporządkowanie okien prawie się nie zmienia, ale przy progu $0.5$ przybywa błędów, więc próg trzeba dobrać na nowo.` },
    { t: 'Dlaczego trafność nie wystarcza', q: R`W tych danych okien biegu i marszu jest tyle samo. Wyobraź sobie tydzień noszenia zegarka: na $1000$ okien tylko $50$ to bieg. **Zastanów się:** jaką trafność ma „model”, który zawsze odpowiada „marsz”? Jaką ma czułość?`,
      a: R`Trafność wynosi $950/1000=95\%$, a czułość $0\%$: taki model nie wykrywa ani jednego biegu, a mimo to wygląda na bardzo dobry. Gdy klasy są nierówno liczne, a w medycynie jest tak prawie zawsze, trafność mówi głównie o tym, która klasa jest częstsza. Dlatego podaje się macierz pomyłek, czułość razem ze swoistością oraz pole AUC, które nie zależą od proporcji klas.` },
  ]);
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, sg);
  draw(); drawZ();
  return { el: root };
}
