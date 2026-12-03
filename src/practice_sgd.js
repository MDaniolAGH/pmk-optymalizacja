/* =====================================================================
   Page "Optymalizacja w praktyce", part 3: mini-batch SGD by epochs on measured data (ACTES, see practice_data.js).
   Linear model of oxygen uptake with five features, 9550 breaths stored in the order of recording.
   Notation of the course notebook: loss L(w), batch B of size |B|, w_{k+1} = w_k - alpha grad L_B(w_k).
   ===================================================================== */
function PrSgd() {
  const P = PM.vo2Sgd(), N = P.n, MAXE = 20, LO = 1e-5, SPEED = { 1: 6000, 32: 150, 256: 20 }, COLS = 191, ROWSN = Math.ceil(N / COLS);
  const S = { B: 256, lr: 0.05, shuffle: true, seed: 1 }, ghosts = [];
  let Q = null;   // the current run
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-sgd';
  prHead(root, 3, prPart('paczki').title); prLinks(root, 'paczki');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Model poboru tlenu ma teraz pięć cech (tętno, moc, czas od początku testu, masa ciała, wzrost) i wyraz wolny, czyli sześć wag. Uczy się na wszystkich ${N} oddechach z testów osiemnastu sportowców.

**Zapis.** W części 2 model liniowy miał postać $Ax\approx b$. W uczeniu maszynowym te same wielkości nazywa się inaczej: macierz cech to $X$, wektor wag to $w$, a wartości zmierzone to $y$. Funkcję kosztu nazywa się stratą (loss) i oznacza $\mathcal{L}$. Tutaj jest nią średni kwadrat reszt:

$$\mathcal{L}(w)=\frac{1}{n}\sum_{i=1}^{n}\ell_i(w),\qquad \ell_i(w)=(\hat{y}_i-y_i)^2$$

**Po co mini-paczki.** Zwykła metoda spadku gradientu oblicza gradient ze wszystkich próbek i dopiero wtedy wykonuje jeden krok: $w_{k+1}=w_k-\alpha\,\nabla\mathcal{L}(w_k)$. Dla milionów próbek jeden krok trwałby bardzo długo. Stochastyczny spadek gradientu na mini-paczkach (mini-batch SGD) w każdym kroku oblicza gradient tylko z losowej podpróbki, czyli paczki (batch) $\mathcal{B}$:

$$w_{k+1}=w_k-\alpha\,\nabla\mathcal{L}_{\mathcal{B}}(w_k),\qquad \mathcal{L}_{\mathcal{B}}(w)=\frac{1}{|\mathcal{B}|}\sum_{i\in\mathcal{B}}\ell_i(w)$$

**Trzy pojęcia.** [[batchset|Paczka]] (batch) to podzbiór próbek użyty w jednym kroku, a liczba jej elementów $|\mathcal{B}|$ to [[bsize|rozmiar paczki]] (batch size). [[epoch|Epoka]] (epoch) to jedno pełne przejście przez wszystkie dane, czyli $n/|\mathcal{B}|$ kroków. Tasowanie (shuffle) to losowa zmiana kolejności próbek na początku każdej epoki, dzięki której paczki są za każdym razem inne.

**Punkt odniesienia.** Dla modelu liniowego minimum straty można obliczyć wprost z równań normalnych. Wykres pokazuje więc nadwyżkę straty nad tym minimum, $\mathcal{L}-\mathcal{L}^{*}$. Dla sieci neuronowej takiego wzoru nie ma i pozostaje wyłącznie metoda iteracyjna.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Jedna epoka</h3>
      <ol class="algo pr-algo"><li><span>Potasuj kolejność próbek.</span></li><li><span>Podziel próbki na paczki o rozmiarze ${K(R`|\mathcal{B}|`)}.</span></li><li><span><b>Dla każdej paczki:</b></span></li><li class="in1"><span>oblicz stratę na paczce i jej gradient,</span></li><li class="in1"><span>zaktualizuj wagi: ${K(R`w\leftarrow w-\alpha\,\nabla\mathcal{L}_{\mathcal{B}}(w)`)}.</span></li><li><span>Zapisz stratę na całym zbiorze danych.</span></li></ol>
      <p class="note">Gradient straty na paczce oblicza w programie mechanizm automatycznego różniczkowania (autograd). Dane są zapisane tak, jak powstały: zawodnik po zawodniku, a u każdego od najmniejszego obciążenia do największego.</p>
      ${prSource(`Faza obciążenia testów wszystkich 18 sportowców: ${N} oddechów.`, 'Dane przeliczono na jeden wiersz na oddech; pominięto uderzenia serca o błędnym odstępie.')}</div>`;
  const algo = [...story.querySelectorAll('.pr-algo li')];

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const bC = Chips({ label: R`Rozmiar paczki $|\mathcal{B}|$`, aria: 'rozmiar paczki', value: 256, options: [{ v: 1, label: '1' }, { v: 32, label: '32' }, { v: 256, label: '256' }, { v: N, label: `${N} (wszystkie)` }] });
  const aS = Slider({ label: R`Współczynnik uczenia $\alpha$`, aria: 'współczynnik uczenia alfa', min: 0.005, max: 0.5, step: 0.005, value: 0.05 });
  const shC = Chips({ label: 'Tasowanie na początku każdej epoki', aria: 'tasowanie', value: true, options: [{ v: true, label: 'tak' }, { v: false, label: 'nie' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Ustawienia uczenia</h3>'; c1.append(bC.el, aS.el, shC.el);
  const bStep = Btn('Krok', '', () => { runner.stop(); step(); draw(); }), bEp = Btn('Epoka', '', () => { runner.stop(); const e = Q.epoch; let g = 0; while (Q.epoch === e && step() && g++ < N); draw(); });
  const bRun = Btn('▶ Uruchom', 'pri', () => { if (over()) reset(); runner.toggle(); }), bReset = Btn('Od nowa', '', () => reset());
  const bCmp = Btn('Porównaj trzy rozmiary paczki', 'sm', () => compare());
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Przebieg</h3>'; const row = el('div', 'btns'); row.append(bStep, bEp, bRun, bReset); c2.append(row, bCmp);
  c2.append(el('small', 'fix3', `Uczenie trwa najwyżej ${MAXE} epok. Po każdej zmianie ustawień zaczyna się od zerowych wag, a poprzedni przebieg zostaje na wykresie straty jako szara linia.`));
  side.append(c1, c2);

  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const tapeCard = el('section', 'card');
  tapeCard.innerHTML = `<div class="plot-t">Dane treningowe w kolejności użycia <small>jeden punkt to jeden oddech, kolor to pobór tlenu</small></div><div class="tapec"><canvas role="img" aria-label="Wszystkie oddechy w kolejności, w jakiej trafiają do kolejnych paczek"></canvas></div>
    ${legend([['sq', 'rgba(0,105,60,.15)', 'mały pobór tlenu'], ['sq', C.green, 'duży pobór tlenu'], ['sq', C.black, 'paczka użyta w ostatnim kroku'], ['sq', C.line2, 'próbki już użyte w tej epoce']])}
    <p class="note">Próbki czyta się wierszami, od lewej do prawej. Bez tasowania widać kolejne testy: każdy zaczyna się jasno (małe obciążenie) i kończy ciemno (wysiłek maksymalny).</p>`;
  const tw = tapeCard.querySelector('.tapec'), tcv = tw.querySelector('canvas');
  const YMAX = Math.max(...P.y), SHADE = Array.from({ length: 24 }, (_, k) => `rgb(${Math.round(232 - 232 * k / 23)},${Math.round(242 - 137 * k / 23)},${Math.round(236 - 176 * k / 23)})`), LEVEL = P.y.map(v => Math.min(23, Math.floor(24 * v / YMAX)));
  function tape() {
    const w = tw.clientWidth; if (w < 40) return;
    const cw = w / COLS, h = Math.ceil(cw * ROWSN), dpr = Math.min(window.devicePixelRatio || 1, 2);
    tw.style.height = h + 'px'; if (tcv.width !== Math.round(w * dpr) || tcv.height !== Math.round(h * dpr)) { tcv.width = Math.round(w * dpr); tcv.height = Math.round(h * dpr); }
    const c = tcv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const used = Q.fresh ? 0 : Math.min(N, Q.bi * S.B), from = Q.fresh ? -1 : (Q.bi - 1) * S.B, sz = Math.max(1, cw - (cw > 3 ? 0.6 : 0));
    for (let k = 0; k < N; k++) { c.globalAlpha = k < used && k < from ? 0.28 : 1; c.fillStyle = SHADE[LEVEL[Q.order[k]]]; c.fillRect((k % COLS) * cw, Math.floor(k / COLS) * cw, sz, sz); }
    c.globalAlpha = 1;
    if (from >= 0) { c.fillStyle = C.black; const to = Math.min(N, from + S.B); if (S.B === 1) c.fillRect((from % COLS) * cw - 2, Math.floor(from / COLS) * cw - 2, cw + 4, cw + 4);
      else for (let r = Math.floor(from / COLS); r <= Math.floor((to - 1) / COLS); r++) { const a = Math.max(from, r * COLS), b = Math.min(to, (r + 1) * COLS); c.globalAlpha = 0.85; c.fillRect((a % COLS) * cw, r * cw, (b - a) * cw, Math.max(sz, 2)); } c.globalAlpha = 1; }
  }
  new ResizeObserver(() => { if (Q) tape(); }).observe(tw);
  const pL = new Plot({ xlabel: R`\text{epoka}`, ylabel: R`\mathcal{L}-\mathcal{L}^{*}`, ylog: true, aria: 'Nadwyżka straty nad minimum w funkcji numeru epoki' });
  const pY = new Plot({ xlabel: R`y\ \text{zmierzone [l/min]}`, ylabel: R`\hat{y}`, aria: 'Przewidywania modelu w funkcji wartości zmierzonych' });
  const lCard = plotCard('Strata na całym zbiorze <small>skala logarytmiczna</small>', pL, legend([['line', C.green, 'bieżący przebieg'], ['dot', C.green, 'po każdej epoce'], ['dash', C.ink3, 'poprzednie przebiegi']]));
  const yCard = plotCard('Przewidywania modelu <small>co ósmy oddech</small>', pY, legend([['dot', C.ink3, 'oddechy'], ['line', C.green, 'przewidywanie równe pomiarowi'], ['ring', C.black, 'paczka użyta w ostatnim kroku']]));
  yCard.append(el('p', 'note', 'Uczenie zaczyna się od zerowych wag, więc na początku wszystkie przewidywania są równe zeru. Dobrze nauczony model układa punkty wzdłuż zielonej linii.'));
  const plots = el('div', 'plots'); plots.append(lCard, yCard);
  const stats = Stats([['e', 'Ukończone epoki', 'epoch'], ['k', 'Krok w bieżącej epoce', 'bsize'], ['s', 'Przetworzone próbki', null], ['f', R`Strata $\mathcal{L}(w)$`, 'loss'], ['x', R`Nadwyżka $\mathcal{L}-\mathcal{L}^{*}$`, 'loss'], ['d', 'Typowy błąd przewidywania', 'rmsev']]);
  const chal = Challenge('praktyka-paczki', R`Dobierz rozmiar paczki, współczynnik uczenia i tasowanie tak, aby już po dwóch epokach nadwyżka straty $\mathcal{L}-\mathcal{L}^{*}$ była mniejsza niż $0.001$. Ustawienia domyślne tego nie osiągają.`);
  main.append(status, tapeCard, plots, stats.el, chal.el); lab.append(side, main);

  const over = () => Q.dead || Q.epoch >= MAXE;
  const tag = (B, lr, sh) => `paczka ${B}, α = ${num(lr, 3)}` + (sh ? '' : ', bez tasowania');
  function newEpoch() { Q.order = S.shuffle ? PM.shuffled(N, Q.g) : Q.ident; Q.bat = Math.ceil(N / S.B); Q.bi = 0; Q.fresh = true; }
  function reset(keep = true) {
    runner.stop();
    if (keep && Q && Q.ep.length > 1) { ghosts.push({ pts: Q.ep, label: tag(Q.B, Q.lr, Q.sh) }); while (ghosts.length > 3) ghosts.shift(); }
    Q = { w: new Array(P.d + 1).fill(0), epoch: 0, g: M.rng(40 + S.seed), hist: [], ep: [], seen: 0, last: null, dead: false, B: S.B, lr: S.lr, sh: S.shuffle, done: false, ident: Array.from({ length: N }, (_, i) => i), every: Math.max(1, Math.ceil(N / S.B / 60)) };
    Q.L = P.loss(Q.w); Q.hist.push([0, Q.L - P.lstar]); Q.ep.push([0, Q.L - P.lstar]); newEpoch();
    status.className = 'status'; status.textContent = `Wagi wyzerowano. ${S.B === N ? `Jedna epoka to jeden krok, który korzysta ze wszystkich ${N} próbek` : `Jedna epoka to ${plN(Q.bat, 'krok', 'kroki', 'kroków')} po ${S.B === 1 ? '1 próbce' : plN(S.B, 'próbka', 'próbki', 'próbek')}`}. Wykonaj krok, całą epokę albo uruchom uczenie.`;
    draw();
  }
  function step() {
    if (over()) return false;
    if (Q.bi >= Q.bat) newEpoch();
    const a = Q.bi * S.B, idx = Q.order.slice(a, Math.min(N, a + S.B)), gr = P.grad(Q.w, idx); Q.w = Q.w.map((v, j) => v - S.lr * gr[j]); Q.bi++; Q.seen += idx.length; Q.last = idx; Q.fresh = false;
    Q.done = Q.bi >= Q.bat;
    if (!Q.w.every(Number.isFinite) || Math.abs(Q.w[0]) > 1e6) { Q.dead = true; Q.L = Infinity; status.className = 'status bad'; status.textContent = 'Strata rośnie bez ograniczeń: współczynnik uczenia jest za duży dla tych danych i tego rozmiaru paczki. Zmniejsz go albo włącz tasowanie.'; return false; }
    if (Q.done || Q.bi % Q.every === 0) { Q.L = P.loss(Q.w); Q.hist.push([Q.epoch + Q.bi / Q.bat, Q.L - P.lstar]); }   // the full-data loss is computed about 60 times per epoch
    if (Q.done) { Q.epoch++; Q.ep.push([Q.epoch, Q.L - P.lstar]); }
    status.className = 'status';
    status.textContent = Q.epoch >= MAXE ? `Wykonano ${MAXE} epok. Nadwyżka straty nad minimum: ${num(Q.L - P.lstar, 3)}.` : Q.done ? `Koniec epoki ${Q.epoch}: każda próbka została użyta dokładnie raz. Na początku następnej epoki próbki ${S.shuffle ? 'zostaną potasowane na nowo' : 'pozostaną w tej samej kolejności'}.`
      : S.B === N ? 'Gradient ze wszystkich próbek: jeden krok to cała epoka.' : `Krok ${Q.bi} z ${Q.bat} w epoce ${Q.epoch + 1}: gradient obliczono tylko z zaznaczonej paczki.`;
    return !over();
  }
  function compare() {
    runner.stop(); ghosts.length = 0;
    for (const B of [32, 256, N]) { const r = PM.sgdRun(P, { batch: B, lr: S.lr, epochs: MAXE, shuffle: S.shuffle, seed: 40 + S.seed }); ghosts.push({ pts: r.hist.map((v, k) => [k, v - P.lstar]), label: tag(B, S.lr, S.shuffle) }); }
    reset(false); status.textContent = `Narysowano trzy pełne przebiegi po ${MAXE} epok dla paczek o rozmiarze 32, 256 i ${N}, z bieżącym współczynnikiem uczenia.`;
  }
  const SUB = Array.from({ length: Math.floor(N / 8) }, (_, i) => 8 * i), cap = v => (Number.isFinite(v) ? Math.min(Math.max(v, LO), 1e3) : 1e3);
  function draw() {
    tape();
    algo.forEach((li, i) => li.classList.toggle('on', Q.fresh ? i < 2 : Q.done ? i === 5 : i === 3 || i === 4));
    pL.setView(0, MAXE, LO, 10);
    pL.draw = q => {
      ghosts.forEach((g, i) => { const pts = g.pts.map(p => [p[0], cap(p[1])]); q.path(pts, { color: C.ink3, width: 1.6, dash: [6, 4] }); const e = pts[Math.min(pts.length - 1, [17, 11, 5][i % 3])]; q.label(e[0], e[1], [[g.label, 'u']], { align: 'center', dy: -12, size: 13.5, color: C.ink2 }); });
      q.path(Q.hist.map(p => [p[0], cap(p[1])]), { color: C.green, width: 1.8 }); q.dots(Q.ep.map(p => [p[0], cap(p[1])]), { color: C.green, r: 3.4 });
    };
    pL.render();
    const pr = i => { const x = P.X[i]; let s = 0; for (let j = 0; j <= P.d; j++) s += x[j] * Q.w[j]; return s; };
    pY.setView(0, 5, -0.5, 5);
    pY.draw = q => { q.seg(0, 0, 5, 5, { color: C.green, width: 2 }); q.dots(SUB.map(i => [P.y[i], pr(i)]), { color: C.ink3, r: 1.9, alpha: 0.5 });
      if (Q.last && Q.last.length <= 256) q.dots(Q.last.map(i => [P.y[i], pr(i)]), { fill: null, stroke: C.black, color: C.black, r: 4, lw: 1.3 }); };
    pY.render();
    stats.set({ e: `${Q.epoch} z ${MAXE}`, k: `${Q.done ? Q.bat : Q.bi} z ${Q.bat}`, s: `${Q.seen}`, f: Number.isFinite(Q.L) ? num(Q.L, 4) : '∞', x: Q.dead ? { t: 'rozbieżność', c: 'bad' } : num(Q.L - P.lstar, 3), d: Number.isFinite(Q.L) ? num(Math.sqrt(Q.L), 3) + ' l/min' : '∞' });
    bStep.disabled = bEp.disabled = over();
    const e2 = Q.ep[2]; chal.set(!!e2 && e2[1] < 1e-3 && !Q.dead, `rozmiar paczki ${Q.B}, współczynnik uczenia ${num(Q.lr, 3)}, tasowanie: ${Q.sh ? 'tak' : 'nie'}, ${e2 ? 'nadwyżka po dwóch epokach ' + num(e2[1], 2) : 'ukończone epoki: ' + Q.epoch + ' z 2'}.`);
  }
  const runner = Runner(step, () => SPEED[S.B] || 3, on => { bRun.textContent = on ? '❚❚ Pauza' : '▶ Uruchom'; });
  runner.onframe = draw;
  bC.onchange = v => { S.B = v; reset(); }; aS.oninput = v => { S.lr = v; reset(); }; shC.onchange = v => { S.shuffle = v; reset(); };
  root._live = () => ({ bsize: `$|\\mathcal{B}|=${S.B}$, czyli ${plN(Q.bat, 'krok', 'kroki', 'kroków')} w epoce`, alpha: `$\\alpha=${tn(S.lr, 3)}$`, nsamp: `$n=${N}$ oddechów`, epoch: `ukończono ${Q.epoch} z ${MAXE}`,
    loss: `teraz $\\mathcal{L}(w)=${tn(Q.L, 4)}$; minimum $\\mathcal{L}^{*}=${tn(P.lstar, 4)}$; nadwyżka $${tn(Q.L - P.lstar, 3)}$`, wvec: `$w=${tv(Q.w, 3)}$; rozwiązanie dokładne: $${tv(P.wstar, 3)}$`, rmsev: `teraz $${tn(Math.sqrt(Q.L), 3)}$ l/min; w minimum $${tn(Math.sqrt(P.lstar), 3)}$ l/min` });

  const set = (B, lr, sh, go) => { runner.stop(); bC.set(B, false); aS.set(lr, false); shC.set(sh, false); S.B = B; S.lr = lr; S.shuffle = sh; reset(); if (go) runner.start(); };
  const run = (B, lr, sh = true) => PM.sgdRun(P, { batch: B, lr, epochs: MAXE, shuffle: sh, seed: 41 }).hist.map(v => v - P.lstar), tail = h => h.slice(-8).reduce((a, b) => a + b, 0) / 8, ex = v => (Number.isFinite(v) && v < 1e6 ? tn(v, 2) : R`\infty`);
  const h32 = run(32, 0.05), hN = run(N, 0.05), hN2 = run(N, 0.2), h1 = run(1, 0.05), h1s = run(1, 0.005), h32n = run(32, 0.05, false), h256b = run(256, 0.2);
  const ev = PM.eigSym(PM.gram(P.X)).map(v => v / N), kap = ev[ev.length - 1] / ev[0];
  const missions = Missions('praktyka-paczki', [
    { t: 'Jedna epoka krok po kroku', q: R`Ustaw rozmiar paczki $256$ i kilka razy naciśnij „Krok”, a potem „Epoka”. Obserwuj pasek danych. **Zastanów się:** ile kroków składa się na jedną epokę? Co zmienia się na pasku po jej zakończeniu?`,
      acts: [['Paczka 256, od nowa', () => set(256, 0.05, true)]],
      a: R`Na epokę przypada $${N}/256\approx 37.3$, czyli po zaokrągleniu w górę $38$ kroków: każdy korzysta z kolejnych $256$ oddechów, a ostatni z tych, które zostały. Wszystkie próbki są użyte dokładnie raz. Na początku następnej epoki próbki są tasowane, więc te same dane trafiają do innych paczek. Już po kilku pierwszych krokach przewidywania przesuwają się w stronę zielonej linii, choć model widział dopiero niewielką część danych.` },
    { t: 'Ta sama praca, inna liczba kroków', q: R`Uruchom uczenie dla paczki obejmującej wszystkie dane, a potem dla paczki o rozmiarze $32$, z tym samym współczynnikiem uczenia $\alpha=0.05$. **Zastanów się:** po ilu epokach każdy z przebiegów zbliża się do minimum? Przecież jedna epoka wymaga w obu przypadkach tyle samo obliczeń.`,
      acts: [[`Paczka ${N}`, () => set(N, 0.05, true, true)], ['Paczka 32', () => set(32, 0.05, true, true)]],
      a: R`Gdy paczka obejmuje cały zbiór, jedna epoka to jeden krok: po $${MAXE}$ epokach nadwyżka straty wynosi jeszcze $${ex(hN[MAXE])}$. Przy paczce o rozmiarze $32$ jedna epoka to $299$ kroków i już po pierwszej nadwyżka spada do $${ex(h32[1])}$. Gradient z $32$ próbek jest mniej dokładny, ale wystarcza, by wskazać dobry kierunek, a kroków jest trzysta razy więcej. Spadek z pełnym gradientem jest tu szczególnie powolny z powodu, który znasz z tematu 2 i z części 2: cechy są współliniowe, więc dolina funkcji straty jest długa (współczynnik uwarunkowania około $${tn(kap, 2)}$), a każdy krok przesuwa punkt wzdłuż niej tylko odrobinę.` },
    { t: 'Szum paczek', q: R`Porównaj końcowe fragmenty krzywych dla różnych rozmiarów paczki, a potem ucz model na pojedynczych próbkach dla dwóch wartości współczynnika uczenia. **Zastanów się:** dlaczego przy małej paczce strata przestaje maleć i „drga”? Jak wpływa na to współczynnik uczenia?`,
      acts: [['Porównaj trzy rozmiary paczki', () => { set(256, 0.05, true); compare(); }], [R`Paczka 1, $\alpha=0.05$`, () => set(1, 0.05, true, true)], [R`Paczka 1, $\alpha=0.005$`, () => set(1, 0.005, true, true)]],
      a: R`W minimum gradient straty na całym zbiorze jest równy zeru, ale gradient pojedynczej paczki nie: każda paczka „ciągnie” wagi w swoją stronę. Punkt nie zatrzymuje się, lecz krąży wokół minimum. Dla paczki o rozmiarze $1$ i $\alpha=0.05$ średnia nadwyżka straty w ostatnich epokach wynosi około $${ex(tail(h1))}$, a po zmniejszeniu współczynnika uczenia do $0.005$ około $${ex(tail(h1s))}$. Mniejszy krok zmniejsza promień tego krążenia, ale spowalnia dojście do minimum. W praktyce zaczyna się więc od większego współczynnika uczenia i zmniejsza się go w trakcie uczenia.` },
    { t: 'Za długi krok', q: R`Dla paczki obejmującej wszystkie dane zwiększaj współczynnik uczenia: $0.2$, a potem $0.4$. **Zastanów się:** przy której wartości uczenie przestaje być zbieżne? Od czego zależy ta granica?`,
      acts: [[`Paczka ${N}, $\\alpha=0.2$`, () => set(N, 0.2, true, true)], [`Paczka ${N}, $\\alpha=0.4$`, () => set(N, 0.4, true, true)]],
      a: R`Dla $\alpha=0.2$ metoda z pełnym gradientem zbiega wyraźnie szybciej niż dla $0.05$: po $${MAXE}$ epokach nadwyżka straty wynosi $${ex(hN2[MAXE])}$ zamiast $${ex(hN[MAXE])}$. Dla $\alpha=0.4$ strata rośnie bez ograniczeń. Granica stabilności to $2/L$, gdzie $L$ oznacza, jak w temacie 2, największą krzywiznę funkcji straty (nie należy mylić tej litery z symbolem straty $\mathcal{L}$). Tutaj $L\approx${tn(2 * ev[ev.length - 1], 3)}$, więc granica wynosi $\alpha\approx${tn(1 / ev[ev.length - 1], 2)}$. To dokładnie ta sama reguła co w temacie 2. Dla małych paczek granica jest jeszcze niższa, bo strata na pojedynczej paczce bywa bardziej stroma niż strata uśredniona po całym zbiorze.` },
    { t: 'Dane bez tasowania', q: R`Wyłącz tasowanie i uruchom uczenie z paczką o rozmiarze $32$. Obserwuj pasek danych i wykres przewidywań w trakcie epoki. **Zastanów się:** co łączy próbki w jednej paczce i dlaczego szkodzi to uczeniu?`,
      acts: [['Paczka 32, bez tasowania', () => set(32, 0.05, false, true)], ['Paczka 32, z tasowaniem', () => set(32, 0.05, true, true)], [R`Paczka 256, $\alpha=0.2$, bez tasowania`, () => set(256, 0.2, false, true)]],
      a: R`Bez tasowania każda paczka zawiera kolejne oddechy jednego zawodnika przy prawie tym samym obciążeniu. Taka paczka nie mówi nic o tym, jak pobór tlenu zależy od cech, więc model dopasowuje się po kolei do każdego wąskiego fragmentu i zapomina poprzednie. Chmura przewidywań kołysze się przez całą epokę, a nadwyżka straty zatrzymuje się na poziomie około $${ex(h32n[MAXE])}$ zamiast $${ex(tail(h32))}$. Przy paczce o rozmiarze $256$ i $\alpha=0.2$ jest jeszcze gorzej: z tasowaniem uczenie przebiega poprawnie (nadwyżka po dwóch epokach $${ex(h256b[2])}$), a bez niego strata rośnie bez ograniczeń. Tasowanie sprawia, że każda paczka jest małym, losowym obrazem całego zbioru. To jeden wiersz programu, o którym najłatwiej zapomnieć, a dane medyczne prawie zawsze są zapisane w kolejności badania.` },
  ]);
  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`Stochastyczny spadek gradientu na mini-paczkach to ta sama reguła kroku co w temacie 2, tylko z gradientem oszacowanym z paczki danych. Wszystko, co wiesz o współczynniku uczenia i o współczynniku uwarunkowania, nadal obowiązuje. Dochodzą trzy decyzje: rozmiar paczki, liczba epok i tasowanie. Tak samo uczy się klasyfikator ze strony o uczeniu maszynowym i każda sieć neuronowa; różnią się tylko model i funkcja straty.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  reset(false);
  return { el: root };
}
