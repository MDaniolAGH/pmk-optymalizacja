/* =====================================================================
   Page "Optymalizacja w praktyce", part 3: mini-batch SGD by epochs on measured data (ACTES, see practice_data.js).
   Linear model of oxygen uptake with five features, 9550 breaths stored in the order of recording.
   Notation of the course notebook: loss L(w), batch B of size |B|, w_{k+1} = w_k - alpha grad L_B(w_k).
   ===================================================================== */
function PrSgd() {
  const P = PM.vo2Sgd(), N = P.n, MAXE = 20, LO = 1e-5, KEEP = 5, COLS = 191, ROWSN = Math.ceil(N / COLS);
  const S = { B: 256, lr: 0.05, shuffle: true, seed: 1 }, runs = [];   // runs: earlier runs kept for comparison, each with its own colour
  const PAL = [[C.black, []], [C.red, []], [C.ink3, []], [C.black, [6, 4]], [C.red, [6, 4]]];
  let Q = null;   // the current run
  /* curvatures of the full loss (mean squared residual): the Hessian is 2 X^T X / n; LC is the largest one, LF the smallest */
  const EV = PM.eigSym(PM.gram(P.X)).map(v => v / N), LC = 2 * EV[EV.length - 1], LF = 2 * EV[0];
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-sgd';
  prHead(root, 3, prPart('paczki').title); prLinks(root, 'paczki');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Wracamy do naszego modelu szacowania poboru tlenu, ale tym razem rozszerzamy go do pięciu cech (tętno, moc, czas od początku testu, masa ciała i wzrost) oraz wyrazu wolnego, co daje łącznie sześć wag. Będziemy go uczyć iteracyjnie na wszystkich ${N} oddechach zarejestrowanych u osiemnastu sportowców.

**Zapis.** W części 2 ten sam model liniowy zapisywaliśmy jako $Ax\approx b$. W uczeniu maszynowym przyjęła się jednak nieco inna notacja: macierz cech oznaczamy literą $X$, wektor wag literą $w$, a wartości docelowe literą $y$. Funkcję kosztu nazywamy funkcją straty (loss) i oznaczamy symbolem $\mathcal{L}$ — w naszym zadaniu będzie to błąd średniokwadratowy:

$$\mathcal{L}(w)=\frac{1}{n}\sum_{i=1}^{n}\ell_i(w),\qquad \ell_i(w)=(\hat{y}_i-y_i)^2$$

**Po co nam mini-paczki.** Klasyczna metoda spadku gradientu oblicza gradient ze wszystkich próbek i dopiero wtedy wykonuje pojedynczy krok: $w_{k+1}=w_k-\alpha\,\nabla\mathcal{L}(w_k)$. Gdy danych są miliony, jeden taki krok staje się bardzo wolny i kosztowny obliczeniowo. Dlatego w praktyce stosujemy stochastyczny spadek gradientu na mini-paczkach (mini-batch SGD), który w każdym kroku wyznacza gradient tylko z niewielkiej losowej podpróbki, czyli paczki (batch) $\mathcal{B}$:

$$w_{k+1}=w_k-\alpha\,\nabla\mathcal{L}_{\mathcal{B}}(w_k),\qquad \mathcal{L}_{\mathcal{B}}(w)=\frac{1}{|\mathcal{B}|}\sum_{i\in\mathcal{B}}\ell_i(w)$$

**Trzy podstawowe pojęcia.** [[batchset|Paczka]] (batch) to podzbiór próbek wykorzystywany w jednym kroku, a liczba jej elementów $|\mathcal{B}|$ to [[bsize|rozmiar paczki]] (batch size). [[epoch|Epoka]] (epoch) oznacza jedno pełne przejście przez cały zbiór treningowy, co przy paczkach o rozmiarze $|\mathcal{B}|$ daje $\lceil n/|\mathcal{B}|\rceil$ kroków (zaokrąglając w górę, gdy ostatnia paczka jest niepełna). Z kolei tasowanie (shuffle) to losowa zmiana kolejności próbek przed każdą epoką, dzięki której w kolejnych epokach układamy inne paczki.

**Punkt odniesienia.** Ponieważ nasz model jest liniowy, dokładne minimum straty potrafimy policzyć bezpośrednio z równań normalnych. Na wykresie możemy więc śledzić nadwyżkę straty ponad to minimum, czyli $\mathcal{L}-\mathcal{L}^{*}$. W przypadku sieci neuronowych takiego gotowego wzoru nie ma i musimy polegać wyłącznie na uczeniu iteracyjnym.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Jedna epoka</h3>
      <ol class="algo pr-algo"><li><span>Potasuj kolejność próbek.</span></li><li><span>Podziel zbiór na paczki o rozmiarze ${K(R`|\mathcal{B}|`)}.</span></li><li><span><b>Dla każdej paczki:</b></span></li><li class="in1"><span>oblicz stratę na paczce oraz jej gradient,</span></li><li class="in1"><span>zaktualizuj wagi: ${K(R`w\leftarrow w-\alpha\,\nabla\mathcal{L}_{\mathcal{B}}(w)`)}.</span></li><li><span>Zapisz wartość straty na całym zbiorze danych.</span></li></ol>
      <p class="note">W bibliotekach uczenia maszynowego gradient straty na paczce wyznacza mechanizm automatycznego różniczkowania (autograd). Zbiór jest zapisany w kolejności rejestracji: zawodnik po zawodniku, a dla każdego z nich od najmniejszego obciążenia do największego.</p>
      ${prSource(`Faza obciążenia testów wszystkich 18 sportowców: ${N} oddechów.`, 'Dane zagregowano do jednego wiersza na oddech; odrzucono pojedyncze błędne pomiary odstępu między uderzeniami.')}</div>`;
  const algo = [...story.querySelectorAll('.pr-algo li')];

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const bS = Slider({ label: R`Rozmiar paczki $|\mathcal{B}|$`, aria: 'rozmiar paczki', min: 1, max: N, value: 256, log: true, sig: 4, hint: `Skala logarytmiczna: od jednej próbki do całego zbioru (${N}).` });
  const bC = Chips({ label: 'Typowe rozmiary', aria: 'typowe rozmiary paczki', value: 256, options: [{ v: 1, label: '1' }, { v: 32, label: '32' }, { v: 256, label: '256' }, { v: N, label: 'cały zbiór' }] });
  const aS = Slider({ label: R`Współczynnik uczenia $\alpha$`, aria: 'współczynnik uczenia alfa', min: 0.005, max: 0.5, step: 0.005, value: 0.05 });
  const shC = Chips({ label: 'Tasowanie na początku każdej epoki', aria: 'tasowanie', value: true, options: [{ v: true, label: 'tak' }, { v: false, label: 'nie' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Uczenie: przebieg i ustawienia</h3>'; c1.append(bS.el, bC.el, aS.el, shC.el);
  const bStep = Btn('Krok', '', () => { runner.stop(); step(); draw(); }), bEp = Btn('Epoka', '', () => { runner.stop(); const e = Q.epoch; let g = 0; while (Q.epoch === e && step() && g++ < N); draw(); });
  const bRun = Btn('▶ Uruchom', 'pri', () => { if (over()) reset(); runner.toggle(); }), bReset = Btn('Od nowa', '', () => reset());
  const bCmp = Btn('Porównaj trzy rozmiary paczki', 'sm', () => compare());
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Porównanie</h3>'; const row = el('div', 'btns'); row.append(bStep, bEp, bRun, bReset); c1.querySelector('h3').after(row); c2.append(bCmp);   // the run buttons stay at the top of the panel, always in view
  c2.append(el('small', 'fix3', `Uczenie trwa maksymalnie ${MAXE} epok. Każda zmiana ustawień zeruje wagi i rozpoczyna przebieg od nowa, a poprzednie przebiegi (najwyżej pięć) pozostają na wykresie i w tabeli porównania, każdy z podpisem.`));
  // what one step does for the current learning rate: the loss along its steepest direction and the successive iterates
  const pA = new Plot({ ratio: '1 / 0.5', ml: 30, mr: 8, mt: 8, mb: 22, aria: 'Kolejne kroki spadku gradientu w najbardziej stromym kierunku funkcji straty dla bieżącego współczynnika uczenia' });
  const aStat = el('p', 'pr-astat'); aStat.setAttribute('role', 'status');
  const aBox = el('div', 'pr-abox'); aBox.innerHTML = `<span class="ctl-l">Co robi jeden krok <small>przekrój straty w najbardziej stromym kierunku</small></span>`; aBox.append(pA.el, aStat); aS.el.after(aBox);   // directly under the slider of the learning rate
  function drawAlpha() {
    const a = S.lr, f = 1 - a * LC, lam = LC / 2, pts = [[1, lam]]; let x = 1;
    for (let k = 0; k < 8 && Math.abs(x) < 6; k++) { x *= f; pts.push([x, lam * x * x]); }
    pA.setView(-1.75, 1.75, 0, lam * 1.75 * 1.75);
    pA.draw = q => {
      q.fn(v => lam * v * v, { color: C.ink3, width: 2, n: 120 });
      for (let k = 0; k + 1 < pts.length; k++) q.arrow(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], { color: a * LC > 2 ? C.red : C.green, width: 1.8, head: 8 });
      q.dots(pts.slice(1), { color: a * LC > 2 ? C.red : C.green, r: 3 }); q.dots([pts[0]], { color: C.black, r: 4.5, stroke: '#fff', lw: 1.2 }); q.star(0, 0);
    };
    pA.render();
    const aL = a * LC, keep = Math.abs(f), flat = 1 - a * LF;
    aStat.className = 'pr-astat' + (aL > 2 ? ' bad' : '');
    const lim = R` Granica stabilności pełnego gradientu: $\alpha L=2$, czyli $\alpha\approx${tn(2 / LC, 2)}$.`;
    aStat.innerHTML = mdi(aL > 2 ? R`$\alpha L=${tn(aL, 3)}>2$: każdy krok oddala punkt od minimum, uczenie jest rozbieżne.` + lim
      : (aL > 1 ? R`$\alpha L=${tn(aL, 3)}$: krok przeskakuje minimum.` : R`$\alpha L=${tn(aL, 3)}$: punkt schodzi jedną stroną doliny.`)
        + R` Po kroku zostaje ${pct(keep)} odległości w kierunku stromym i ${(100 * flat).toFixed(2)}% w najbardziej płaskim.` + lim);
  }
  side.append(c1, c2);

  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const tapeCard = el('section', 'card');
  tapeCard.innerHTML = `<div class="plot-t">Dane treningowe w kolejności przetwarzania <small>jeden punkt to jeden oddech, kolor oznacza pobór tlenu</small></div><div class="tapec"><canvas role="img" aria-label="Wszystkie oddechy w kolejności, w jakiej trafiają do kolejnych paczek"></canvas></div>
    ${legend([['sq', 'rgba(0,105,60,.15)', 'mały pobór tlenu'], ['sq', C.green, 'duży pobór tlenu'], ['sq', C.black, 'paczka użyta w ostatnim kroku'], ['ring', C.red, 'ramka: paczka, którą wykorzysta następny krok'], ['line', C.ink2, 'ciemna kreska: początek kolejnej paczki'], ['sq', C.line2, 'próbki już użyte w tej epoce']])}
    <p class="note tape-n" role="status"></p>
    <div class="plot-t tape-zt">Następna paczka w powiększeniu <small>każda kratka to jeden oddech z ramki powyżej</small></div><div class="tapez"><canvas role="img" aria-label="Próbki paczki, którą wykorzysta następny krok, w powiększeniu"></canvas></div>
    <p class="note">Próbki przetwarzane są wierszami, od lewej do prawej. Bez tasowania wyraźnie widać kolejne testy: każdy zaczyna się jasno (małe obciążenie) i kończy ciemno (wysiłek maksymalny).</p>`;
  const tw = tapeCard.querySelector('.tapec'), tcv = tw.querySelector('canvas'), tapeN = tapeCard.querySelector('.tape-n'), tz = tapeCard.querySelector('.tapez'), zcv = tz.querySelector('canvas'), ZMAX = 384, ZH = 46;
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
    // how the samples are divided: a tick where each batch begins (left out when the batches are only a few cells long)
    if (S.B >= 8 && S.B < N) { c.fillStyle = 'rgba(20,20,20,.6)'; for (let k = S.B; k < N; k += S.B) c.fillRect((k % COLS) * cw - 0.7, Math.floor(k / COLS) * cw, 1.4, sz); }
    // frame around the batch the next step will use; after the last step of an epoch the order is about to change, so there is none
    const a0 = Q.bi * S.B, b0 = Math.min(N, a0 + S.B);
    if (!Q.done && a0 < N) {
      const r0 = Math.floor(a0 / COLS), c0 = a0 % COLS, r1 = Math.floor((b0 - 1) / COLS), c1 = ((b0 - 1) % COLS) + 1, X = k => Math.min(w - 1, Math.max(1, k * cw)), Y = r => Math.min(h - 1, Math.max(1, r * cw));
      c.strokeStyle = C.red; c.lineWidth = 2.6; c.lineJoin = 'miter'; c.beginPath();
      if (r0 === r1) c.rect(X(c0), Y(r0), X(c1) - X(c0), Y(r0 + 1) - Y(r0));
      else { c.moveTo(X(c0), Y(r0)); c.lineTo(X(COLS), Y(r0)); c.lineTo(X(COLS), Y(r1)); c.lineTo(X(c1), Y(r1)); c.lineTo(X(c1), Y(r1 + 1)); c.lineTo(X(0), Y(r1 + 1)); c.lineTo(X(0), Y(r0 + 1)); c.lineTo(X(c0), Y(r0 + 1)); c.closePath(); }
      c.stroke();
    }
    tapeN.textContent = Q.done ? `Epoka zakończona: ${Q.bat === 1 ? 'jedyna paczka, czyli cały zbiór, została użyta' : 'wszystkie ' + plN(Q.bat, 'paczka została użyta', 'paczki zostały użyte', 'paczek zostało użytych')}.${Q.epoch < MAXE ? (S.shuffle ? ' Następny krok potasuje próbki i zacznie nową epokę.' : ' Następny krok zacznie nową epokę w tej samej kolejności.') : ''}`
      : `Następny krok: paczka ${Q.bi + 1} z ${Q.bat} w tej epoce, ${b0 - a0 === 1 ? `próbka na pozycji ${b0}` : `próbki na pozycjach ${a0 + 1}–${b0} (${plN(b0 - a0, 'próbka', 'próbki', 'próbek')})`}.${b0 - a0 > ZMAX ? ` W powiększeniu pokazano pierwsze ${ZMAX}.` : ''}`;
    // the same batch enlarged: with shuffling it is a mixture of all loads, without it nearly one shade
    const zw = tz.clientWidth; if (zw < 40) return;
    if (zcv.width !== Math.round(zw * dpr) || zcv.height !== Math.round(ZH * dpr)) { zcv.width = Math.round(zw * dpr); zcv.height = Math.round(ZH * dpr); }
    const z = zcv.getContext('2d'); z.setTransform(dpr, 0, 0, dpr, 0, 0); z.clearRect(0, 0, zw, ZH);
    if (!Q.done && a0 < N) {
      const n = Math.min(b0 - a0, ZMAX), rows = n > 64 ? 2 : 1, cols = Math.ceil(n / rows), zc = (zw - 4) / cols, zr = (ZH - 4) / rows, gap = zc > 4 ? 1 : 0;
      for (let k = 0; k < n; k++) { z.fillStyle = SHADE[LEVEL[Q.order[a0 + k]]]; z.fillRect(2 + (k % cols) * zc, 2 + Math.floor(k / cols) * zr, Math.max(1, zc - gap), zr - 1); }
      z.strokeStyle = C.red; z.lineWidth = 2; z.strokeRect(1, 1, zw - 2, ZH - 2);
    }
  }
  new ResizeObserver(() => { if (Q) tape(); }).observe(tw);
  const pL = new Plot({ xlabel: R`\text{epoka}`, ylabel: R`\mathcal{L}-\mathcal{L}^{*}`, ylog: true, aria: 'Nadwyżka straty ponad minimum w funkcji numeru epoki' });
  const pY = new Plot({ xlabel: R`y\ \text{zmierzone [l/min]}`, ylabel: R`\hat{y}\ [\text{l/min}]`, aria: 'Predykcje modelu w funkcji wartości zmierzonych' });
  const lCard = plotCard('Strata na całym zbiorze <small>skala logarytmiczna</small>', pL, legend([['line', C.green, 'bieżący przebieg'], ['dot', C.green, 'po każdej epoce'], ['line', C.black, 'poprzednie przebiegi: podpisy na wykresie, kolory jak w tabeli']]));
  const yCard = plotCard('Predykcje modelu <small>co ósmy oddech</small>', pY, legend([['dot', C.ink3, 'oddechy'], ['line', C.green, 'predykcja równa pomiarowi'], ['ring', C.black, 'paczka użyta w ostatnim kroku']]));
  yCard.append(el('p', 'note', 'Uczenie zaczyna się od wag zerowych, więc początkowo wszystkie predykcje wynoszą zero. Dobrze dopasowany model skupia punkty wzdłuż zielonej prostej.'));
  const plots = el('div', 'plots'); plots.append(lCard, yCard);
  const stats = Stats([['e', 'Ukończone epoki', 'epoch'], ['k', 'Krok w bieżącej epoce', 'bsize'], ['s', 'Przetworzone próbki', null], ['f', R`Strata $\mathcal{L}(w)$`, 'loss'], ['x', R`Nadwyżka $\mathcal{L}-\mathcal{L}^{*}$`, 'loss'], ['d', 'RMSE na zbiorze treningowym', 'rmsev']]);
  const chal = Challenge('praktyka-paczki', R`Dobierz rozmiar paczki, współczynnik uczenia i tasowanie tak, aby już po dwóch epokach nadwyżka straty $\mathcal{L}-\mathcal{L}^{*}$ spadła poniżej $0.001$. Domyślne ustawienia nie spełniają tego warunku.`);
  const cmp = el('section', 'card pr-cmp');
  cmp.innerHTML = `<h3 class="card-h">Porównanie przebiegów</h3><div class="tblw"><table class="tbl pr-runs"><thead><tr><th>Przebieg</th><th>Rozmiar paczki</th><th>${K(R`\alpha`)}</th><th>Tasowanie</th><th>Kroków w epoce</th><th>Nadwyżka po 1. epoce</th><th>Nadwyżka na końcu</th></tr></thead><tbody></tbody></table></div>`;
  const bWipe = Btn('Wyczyść porównanie', 'sm link', () => { runs.length = 0; draw(); }); cmp.append(bWipe);
  const cmpBody = cmp.querySelector('tbody');
  main.append(status, tapeCard, plots, cmp, stats.el, chal.el); lab.append(side, main);

  const over = () => Q.dead || Q.epoch >= MAXE;
  const tag = (B, lr, sh) => `paczka ${B}, α = ${num(lr, 3)}` + (sh ? '' : ', bez tasowania');
  /* an earlier run stays on the plot and in the table; the oldest one goes when there are more than KEEP */
  function keepRun(r) { while (runs.length >= KEEP) runs.shift(); const used = new Set(runs.map(x => x.pal)); r.pal = [0, 1, 2, 3, 4].find(k => !used.has(k)); runs.push(r); }
  function newEpoch() { Q.order = S.shuffle ? PM.shuffled(N, Q.g) : Q.ident; Q.bat = Math.ceil(N / S.B); Q.bi = 0; Q.fresh = true; }
  function reset(keep = true) {
    runner.stop();
    if (keep && Q && Q.ep.length > 1) keepRun({ B: Q.B, lr: Q.lr, sh: Q.sh, pts: Q.ep, dead: Q.dead });
    Q = { w: new Array(P.d + 1).fill(0), epoch: 0, g: M.rng(40 + S.seed), hist: [], ep: [], seen: 0, last: null, dead: false, B: S.B, lr: S.lr, sh: S.shuffle, done: false, ident: Array.from({ length: N }, (_, i) => i), every: Math.max(1, Math.ceil(N / S.B / 60)) };
    Q.L = P.loss(Q.w); Q.hist.push([0, Q.L - P.lstar]); Q.ep.push([0, Q.L - P.lstar]); newEpoch();
    status.className = 'status'; status.textContent = `Wagi wyzerowano. ${S.B === N ? `Jedna epoka to jeden krok wykorzystujący wszystkie ${N} próbek` : `Jedna epoka składa się z ${plN(Q.bat, 'kroku', 'kroków', 'kroków')} po ${plN(S.B, 'próbce', 'próbki', 'próbek')}`}. Wykonaj pojedynczy krok, całą epokę lub uruchom uczenie.`;
    draw();
  }
  function step() {
    if (over()) return false;
    if (Q.bi >= Q.bat) newEpoch();
    const a = Q.bi * S.B, idx = Q.order.slice(a, Math.min(N, a + S.B)), gr = P.grad(Q.w, idx); Q.w = Q.w.map((v, j) => v - S.lr * gr[j]); Q.bi++; Q.seen += idx.length; Q.last = idx; Q.fresh = false;
    Q.done = Q.bi >= Q.bat;
    if (!Q.w.every(Number.isFinite) || Math.abs(Q.w[0]) > 1e6) { Q.dead = true; Q.L = Infinity; status.className = 'status bad'; status.textContent = 'Uczenie jest rozbieżne (wartość straty rośnie nieograniczenie): współczynnik uczenia jest zbyt duży dla tych danych i wybranego rozmiaru paczki. Zmniejsz α albo włącz tasowanie.'; return false; }
    if (Q.done || Q.bi % Q.every === 0) { Q.L = P.loss(Q.w); Q.hist.push([Q.epoch + Q.bi / Q.bat, Q.L - P.lstar]); }   // the full-data loss is computed about 60 times per epoch
    if (Q.done) { Q.epoch++; Q.ep.push([Q.epoch, Q.L - P.lstar]); }
    status.className = 'status';
    status.textContent = Q.epoch >= MAXE ? `Zakończono ${MAXE} epok. Nadwyżka straty ponad minimum wynosi ${num(Q.L - P.lstar, 3)}.` : Q.done ? `Zakończono epokę ${Q.epoch}: każda próbka została użyta dokładnie raz. Przed kolejną epoką próbki ${S.shuffle ? 'zostaną ponownie potasowane' : 'pozostaną w tej samej kolejności'}.`
      : S.B === N ? 'Pełny gradient ze wszystkich próbek: jeden krok odpowiada całej epoce.' : `Krok ${Q.bi} z ${Q.bat} w epoce ${Q.epoch + 1}: gradient obliczono wyłącznie na zaznaczonej paczce.`;
    return !over();
  }
  function compare() {
    runner.stop(); runs.length = 0;
    for (const B of [32, 256, N]) { const r = PM.sgdRun(P, { batch: B, lr: S.lr, epochs: MAXE, shuffle: S.shuffle, seed: 40 + S.seed }); keepRun({ B, lr: S.lr, sh: S.shuffle, pts: r.hist.map((v, k) => [k, v - P.lstar]), dead: !Number.isFinite(r.hist[r.hist.length - 1]) }); }
    reset(false); status.textContent = `Wyznaczono trzy pełne przebiegi po ${MAXE} epok dla paczek o rozmiarze 32, 256 oraz ${N} przy bieżącej wartości α.`;
  }
  const SUB = Array.from({ length: Math.floor(N / 8) }, (_, i) => 8 * i), cap = v => (Number.isFinite(v) ? Math.min(Math.max(v, LO), 1e3) : 1e3);
  function draw() {
    tape();
    algo.forEach((li, i) => li.classList.toggle('on', Q.fresh ? i < 2 : Q.done ? i === 5 : i === 3 || i === 4));
    pL.setView(0, MAXE, LO, 10);
    pL.draw = q => {
      const labels = [];   // [x, value, text, colour, bold]
      runs.forEach(r => { const pts = r.pts.map(p => [p[0], cap(p[1])]), [col, dash] = PAL[r.pal]; q.path(pts, { color: col, width: 1.7, dash }); const e = pts[pts.length - 1]; labels.push([e[0], e[1], tag(r.B, r.lr, r.sh), col, false]); });
      const cur = Q.hist.map(p => [p[0], cap(p[1])]);
      q.path(cur, { color: C.green, width: 2 }); q.dots(Q.ep.map(p => [p[0], cap(p[1])]), { color: C.green, r: 3.4 });
      labels.push([cur[cur.length - 1][0], cur[cur.length - 1][1], 'bieżący: ' + tag(Q.B, Q.lr, Q.sh), C.greenD, true]);
      // every curve is signed at its end; labels that would overlap are moved apart vertically
      const L = labels.map(l => ({ l, y: q.Y(l[1]) - 11 })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < L.length; i++) if (L[i].y - L[i - 1].y < 16) L[i].y = L[i - 1].y + 16;
      L.forEach(({ l, y }) => { const right = l[0] > MAXE * 0.55; q.label(l[0], l[1], [[l[2], l[4] ? 'b' : 'u']], { align: right ? 'right' : 'left', dx: right ? -6 : 8, dy: y - q.Y(l[1]), size: 13.5, color: l[3] }); });
    };
    pL.render();
    const pr = i => { const x = P.X[i]; let s = 0; for (let j = 0; j <= P.d; j++) s += x[j] * Q.w[j]; return s; };
    pY.setView(0, 5, -0.5, 5);
    pY.draw = q => { q.seg(0, 0, 5, 5, { color: C.green, width: 2 }); q.dots(SUB.map(i => [P.y[i], pr(i)]), { color: C.ink3, r: 1.9, alpha: 0.5 });
      if (Q.last && Q.last.length <= 256) q.dots(Q.last.map(i => [P.y[i], pr(i)]), { fill: null, stroke: C.black, color: C.black, r: 4, lw: 1.3 }); };
    pY.render();
    const exc = v => (Number.isFinite(v) && v < 1e3 ? num(v, 2) : '∞'), sw = (col, dash) => `<i class="pr-sw${dash.length ? ' dash' : ''}" style="--c:${col}"></i>`;
    const rowOf = (name, col, dash, r) => `<tr><td>${sw(col, dash)}${name}</td><td>${r.B === N ? `${N} (cały zbiór)` : r.B}</td><td>${num(r.lr, 3)}</td><td>${r.sh ? 'tak' : 'nie'}</td><td>${Math.ceil(N / r.B)}</td><td>${r.pts.length > 1 ? exc(r.pts[1][1]) : '—'}</td><td>${r.dead ? 'rozbieżność' : r.pts.length > 1 ? `${exc(r.pts[r.pts.length - 1][1])} (epoka ${r.pts[r.pts.length - 1][0]})` : '—'}</td></tr>`;
    cmpBody.innerHTML = rowOf('bieżący', C.green, [], { B: Q.B, lr: Q.lr, sh: Q.sh, pts: Q.ep, dead: Q.dead }) + runs.map((r, i) => rowOf(`poprzedni ${runs.length - i}`, PAL[r.pal][0], PAL[r.pal][1], r)).reverse().join('')
      + Array.from({ length: KEEP - runs.length }, () => '<tr class="blank"><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('');
    bWipe.disabled = !runs.length;
    stats.set({ e: `${Q.epoch} z ${MAXE}`, k: `${Q.done ? Q.bat : Q.bi} z ${Q.bat}`, s: `${Q.seen}`, f: Number.isFinite(Q.L) ? num(Q.L, 4) : '∞', x: Q.dead ? { t: 'rozbieżność', c: 'bad' } : num(Q.L - P.lstar, 3), d: Number.isFinite(Q.L) ? num(Math.sqrt(Q.L), 3) + ' l/min' : '∞' });
    bStep.disabled = bEp.disabled = over();
    const e2 = Q.ep[2], cfg = `Przy paczce o rozmiarze ${Q.B}, α = ${num(Q.lr, 3)} i ${Q.sh ? 'włączonym' : 'wyłączonym'} tasowaniu`;
    const cMsg = Q.dead ? `${cfg} uczenie stało się rozbieżne — zmniejsz α lub włącz tasowanie.`
      : !e2 ? `${cfg} ukończono dotąd ${Q.epoch} z 2 wymaganych epok — uruchom uczenie co najmniej na dwie epoki.`
      : e2[1] < 1e-3 ? `${cfg} nadwyżka straty po dwóch epokach spadła do ${num(e2[1], 2)} (poniżej wymaganego progu 0.001).`
      : `${cfg} nadwyżka straty po dwóch epokach wynosi ${num(e2[1], 2)}, czyli nadal przekracza próg 0.001.`;
    chal.set(!!e2 && e2[1] < 1e-3 && !Q.dead, cMsg);
  }
  const runner = Runner(step, () => Math.max(3, Q.bat / 1.8),   // about two seconds per epoch, whatever the batch size
    on => { bRun.textContent = on ? '❚❚ Pauza' : '▶ Uruchom'; });
  runner.onframe = draw;
  const setB = v => { const B = Math.max(1, Math.min(N, Math.round(v))); bS.set(B, false); bC.set(B, false); S.B = B; reset(); };   // whole numbers only
  bS.oninput = setB; bC.onchange = setB; aS.oninput = v => { S.lr = v; drawAlpha(); reset(); }; shC.onchange = v => { S.shuffle = v; reset(); };
  root._live = () => ({ bsize: `$|\\mathcal{B}|=${S.B}$, czyli ${plN(Q.bat, 'krok', 'kroki', 'kroków')} w epoce`, alpha: `$\\alpha=${tn(S.lr, 3)}$`, nsamp: `$n=${N}$ oddechów`, epoch: `ukończono ${Q.epoch} z ${MAXE}`,
    loss: `teraz $\\mathcal{L}(w)=${tn(Q.L, 4)}$; minimum $\\mathcal{L}^{*}=${tn(P.lstar, 4)}$; nadwyżka $${tn(Q.L - P.lstar, 3)}$`, wvec: `$w=${tv(Q.w, 3)}$; rozwiązanie dokładne: $${tv(P.wstar, 3)}$`, rmsev: `teraz $${tn(Math.sqrt(Q.L), 3)}$ l/min; w minimum $${tn(Math.sqrt(P.lstar), 3)}$ l/min` });

  const set = (B, lr, sh, go) => { runner.stop(); bS.set(B, false); bC.set(B, false); aS.set(lr, false); shC.set(sh, false); S.B = B; S.lr = lr; S.shuffle = sh; drawAlpha(); reset(); if (go) runner.start(); };
  const run = (B, lr, sh = true) => PM.sgdRun(P, { batch: B, lr, epochs: MAXE, shuffle: sh, seed: 41 }).hist.map(v => v - P.lstar), tail = h => h.slice(-8).reduce((a, b) => a + b, 0) / 8, ex = v => (Number.isFinite(v) && v < 1e6 ? tn(v, 2) : R`\infty`);
  const h32 = run(32, 0.05), hN = run(N, 0.05), hN2 = run(N, 0.2), h1 = run(1, 0.05), h1s = run(1, 0.005), h32n = run(32, 0.05, false), h256b = run(256, 0.2);
  const ev = PM.eigSym(PM.gram(P.X)).map(v => v / N), kap = ev[ev.length - 1] / ev[0];
  const missions = Missions('praktyka-paczki', [
    { t: 'Jedna epoka krok po kroku', q: R`Ustaw rozmiar paczki $256$, kliknij kilkukrotnie „Krok”, a następnie „Epoka”, obserwując pasek danych. **Zastanów się:** ile kroków przypada na jedną epokę i co zmienia się na pasku po jej zakończeniu?`,
      acts: [['Paczka 256, od nowa', () => set(256, 0.05, true)]],
      a: R`Na jedną epokę przypada $${N}/256\approx 37.3$, czyli po zaokrągleniu w górę $38$ kroków: każdy przetwarza kolejne $256$ oddechów, a ostatni — pozostałe próbki. Wszystkie dane zostają wykorzystane dokładnie raz. Na początku kolejnej epoki próbki są ponownie tasowane, więc trafiają do innych paczek. Już po kilku krokach predykcje zbliżają się do zielonej prostej, mimo że model przetworzył dopiero ułamek zbioru.` },
    { t: 'Ten sam nakład obliczeń, inna liczba kroków', q: R`Uruchom uczenie dla paczki obejmującej cały zbiór, a następnie dla paczki o rozmiarze $32$, zachowując ten sam współczynnik uczenia $\alpha=0.05$. **Zastanów się:** po ilu epokach oba przebiegi zbliżają się do minimum, mimo że każda epoka wiąże się z takim samym nakładem obliczeń?`,
      acts: [[`Paczka ${N}`, () => set(N, 0.05, true, true)], ['Paczka 32', () => set(32, 0.05, true, true)]],
      a: R`Gdy paczka obejmuje cały zbiór, jedna epoka to tylko jeden krok: po $${MAXE}$ epokach nadwyżka straty nadal wynosi $${ex(hN[MAXE])}$. Dla paczki o rozmiarze $32$ na jedną epokę przypada $299$ kroków i już po pierwszej epoce nadwyżka spada do $${ex(h32[1])}$. Gradient oszacowany z $32$ próbek jest zaszumiony, ale wystarczająco dokładny, by kierować wagi w stronę minimum, a aktualizacji wag jest blisko trzysta razy więcej. Pełny spadek gradientu jest tu tak powolny z przyczyny znanej z tematu 2 i części 2: współliniowe cechy tworzą wydłużoną dolinę funkcji straty (współczynnik uwarunkowania około $${tn(kap, 2)}$), wzdłuż której pojedynczy krok daje niewielki postęp.` },
    { t: 'Szum gradientu przy małych paczkach', q: R`Porównaj końcowe fragmenty krzywych dla trzech rozmiarów paczki, a następnie uruchom uczenie na pojedynczych próbkach ($|\mathcal{B}|=1$) dla dwóch wartości współczynnika uczenia. **Zastanów się:** dlaczego dla małej paczki strata przestaje gładko maleć i zaczyna drgać, oraz jak wpływa na to wartość $\alpha$?`,
      acts: [['Porównaj trzy rozmiary paczki', () => { set(256, 0.05, true); compare(); }], [R`Paczka 1, $\alpha=0.05$`, () => set(1, 0.05, true, true)], [R`Paczka 1, $\alpha=0.005$`, () => set(1, 0.005, true, true)]],
      a: R`W minimum globalnym gradient straty obliczony na całym zbiorze jest równy zeru, ale gradient pojedynczej paczki pozostaje niezerowy i w każdym kroku odchyla wektor wag w innym kierunku. Trajektoria nie zatrzymuje się więc dokładnie w minimum, lecz oscyluje w jego otoczeniu. Dla $|\mathcal{B}|=1$ i $\alpha=0.05$ średnia nadwyżka straty w ostatnich epokach wynosi około $${ex(tail(h1))}$, a po zmniejszeniu $\alpha$ do $0.005$ spada do około $${ex(tail(h1s))}$. Mniejszy współczynnik uczenia ogranicza amplitudę tych drgań, lecz wydłuża dochodzenie do minimum. W praktyce stosuje się zatem harmonogram zmian współczynnika uczenia (learning rate schedule): rozpoczyna się od większego $\alpha$ i stopniowo się je zmniejsza.` },
    { t: 'Zbyt duży współczynnik uczenia', q: R`Dla paczki obejmującej cały zbiór zwiększaj współczynnik uczenia: najpierw do $0.2$, a potem do $0.4$. **Zastanów się:** powyżej jakiej wartości algorytm traci zbieżność i co wyznacza tę granicę?`,
      acts: [[`Paczka ${N}, $\\alpha=0.2$`, () => set(N, 0.2, true, true)], [`Paczka ${N}, $\\alpha=0.4$`, () => set(N, 0.4, true, true)]],
      a: R`Dla $\alpha=0.2$ pełny spadek gradientu zbiega znacznie szybciej niż dla $0.05$: po $${MAXE}$ epokach nadwyżka straty wynosi $${ex(hN2[MAXE])}$ wobec $${ex(hN[MAXE])}$. Natomiast dla $\alpha=0.4$ proces rozbiega się i strata rośnie nieograniczenie. Granicę stabilności wyznacza warunek $2/L$, gdzie $L$ oznacza największą krzywiznę funkcji straty (jak w temacie 2; nie należy mylić tej wielkości z symbolem straty $\mathcal{L}$). Tutaj $L\approx${tn(2 * ev[ev.length - 1], 3)}$, co daje granicę $\alpha\approx${tn(1 / ev[ev.length - 1], 2)}$. Dla małych paczek dopuszczalna wartość $\alpha$ bywa jeszcze niższa, ponieważ strata na pojedynczej paczce może mieć lokalnie większą krzywiznę niż strata uśredniona po całym zbiorze.` },
    { t: 'Skutki braku tasowania danych', q: R`Wyłącz tasowanie i uruchom uczenie z paczką o rozmiarze $32$, obserwując pasek danych oraz wykres predykcji w trakcie epoki. **Zastanów się:** co łączy próbki trafiające do jednej paczki i dlaczego pogarsza to uczenie?`,
      acts: [['Paczka 32, bez tasowania', () => set(32, 0.05, false, true)], ['Paczka 32, z tasowaniem', () => set(32, 0.05, true, true)], [R`Paczka 256, $\alpha=0.2$, bez tasowania`, () => set(256, 0.2, false, true)]],
      a: R`Bez tasowania każda paczka zawiera kolejne oddechy jednego zawodnika przy niemal stałym obciążeniu. Taka jednorodna paczka daje silnie obciążony estymator gradientu, przez co wagi dopasowują się kolejno do wąskich fragmentów zapisu kosztem poprzednich. Chmura predykcji waha się przez całą epokę, a nadwyżka straty zatrzymuje się na poziomie około $${ex(h32n[MAXE])}$ zamiast $${ex(tail(h32))}$. Dla paczki o rozmiarze $256$ i $\alpha=0.2$ różnica jest jeszcze ostrzejsza: z tasowaniem uczenie zbiega poprawnie (nadwyżka po dwóch epokach wynosi $${ex(h256b[2])}$), podczas gdy bez tasowania staje się rozbieżne. Tasowanie sprawia, że każda paczka stanowi losową reprezentację całego zbioru — jest to szczególnie istotne w danych biomedycznych, które niemal zawsze są uporządkowane według czasu pomiaru lub kolejności pacjentów.` },
  ]);
  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`Stochastyczny spadek gradientu na mini-paczkach korzysta dokładnie z tej samej reguły kroku co klasyczny spadek gradientu z tematu 2 — różnica polega na tym, że pełny gradient zastępujemy jego estymatorem z jednej paczki danych. Wszystkie wnioski o współczynniku uczenia i uwarunkowaniu pozostają więc aktualne, a dochodzą do nich trzy ważne decyzje: rozmiar paczki, liczba epok oraz tasowanie danych. Dokładnie według tego samego schematu uczymy regresję logistyczną i głębokie sieci neuronowe — zmienia się wyłącznie postać modelu oraz funkcja straty.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  drawAlpha(); reset(false);
  return { el: root };
}
