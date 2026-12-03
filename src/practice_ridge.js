/* =====================================================================
   Page "Optymalizacja w praktyce", part 2: ridge regression on measured data (ACTES, see practice_data.js).
   Experiment 1: oxygen uptake of one athlete from two nearly collinear features (heart rate, power), 40 breaths.
   Experiment 2: twelve features, model trained on six athletes and judged on twelve others.
   Notation of the course notebook: matrix A, coefficients x (intercept x_0), measured values b, cost J(x).
   ===================================================================== */
function PrRidge() {
  const N = 40, VIEW = [-0.55, 1.3, -0.55, 1.3], NREP = 200, LMIN = 1e-3, LMAX = 1e4, SPLIT = 6;
  const S = { id: 13, seed: 1, D: null, lam: LMIN, reps: null }, ROWS = {}, ALL = {};
  const rows = id => ROWS[id] || (ROWS[id] = PM.rowsOf(id)), all = id => ALL[id] || (ALL[id] = (() => { const P = PM.pairProblem(rows(id)); return { P, w: PM.ridge(P.G, P.b, 0) }; })());
  const draw40 = (id, g) => PM.pairProblem(rows(id), PM.sample(rows(id).length, N, g));
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-ridge';
  prHead(root, 2, prPart('regularyzacja').title); prLinks(root, 'regularyzacja');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Pobór tlenu jest wzorcową miarą wysiłku: jeden litr tlenu odpowiada około $5$ kcal wydatku energetycznego. Mierzy się go w laboratorium za pomocą maski i analizatora gazów. Poza laboratorium chcemy go szacować z wielkości dostępnych na co dzień: tętna i mocy na pedałach. Model jest liniowy: przewidywany pobór tlenu to $x_0+x_1\cdot\text{tętno}+x_2\cdot\text{moc}$, przy czym obie cechy są standaryzowane.

**Zapis.** Pomiary układamy w macierz $A$: jeden wiersz to jeden oddech, a kolumny odpowiadają wyrazowi wolnemu (kolumna jedynek) i kolejnym cechom. Szukane współczynniki tworzą wektor $x$, a zmierzone wartości poboru tlenu wektor $b$. Model ma spełniać $Ax\approx b$, a metoda najmniejszych kwadratów prowadzi do równań normalnych $A^{\mathsf{T}}Ax=A^{\mathsf{T}}b$.

**Trudność.** W teście o rosnącym obciążeniu tętno rośnie razem z mocą. Kolumny macierzy $A$ są prawie liniowo zależne, czyli współliniowe (collinear): niosą niemal tę samą informację. Dane dobrze wyznaczają sumę $x_1+x_2$, ale prawie nic nie mówią o tym, jak ją rozdzielić między oba współczynniki. Macierz $A^{\mathsf{T}}A$ jest źle uwarunkowana, mapa kosztu ma długą, płaską dolinę, a jej minimum przesuwa się daleko przy drobnej zmianie danych.

**Rozwiązanie.** Do funkcji kosztu dodaje się karę za duże współczynniki. To regularyzacja grzbietowa (ridge), nazywana też karą $L_2$; model z taką karą to regresja grzbietowa (ridge regression):

$$J(x)=\lVert Ax-b\rVert_2^2+\lambda\lVert x\rVert_2^2,\qquad \lambda\ge 0$$

Parametr $\lambda$ ustala siłę kary. Przyrównanie gradientu do zera daje równania normalne, w których do przekątnej macierzy dodano $\lambda$:

$$(A^{\mathsf{T}}A+\lambda I)\,x=A^{\mathsf{T}}b$$

**Uwarunkowanie.** Jeśli macierz $A^{\mathsf{T}}A$ ma wartości własne $\mu_i\ge 0$, to po dodaniu $\lambda I$ każda z nich rośnie o $\lambda$, więc współczynnik uwarunkowania maleje:

$$\kappa(A^{\mathsf{T}}A+\lambda I)=\frac{\mu_{\max}+\lambda}{\mu_{\min}+\lambda}$$

Dla $\lambda>0$ układ ma rozwiązanie nawet wtedy, gdy dwie kolumny są identyczne.

**Uwaga na oznaczenia.** W temacie 6 i w części 1 litera $J$ oznaczała jakobian reszt. Tutaj $J(x)$ jest funkcją kosztu z karą, a $x$ wektorem współczynników, czyli tym, co w uczeniu maszynowym nazywa się wagami.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: test wysiłkowy</h3>
      <dl class="kvs"><div class="kv"><dt>Przebieg testu</dt><dd>moc rośnie stopniowo aż do wyczerpania</dd></div><div class="kv"><dt>Jeden wiersz danych</dt><dd>jeden oddech</dd></div><div class="kv"><dt>Wielkość przewidywana</dt><dd>pobór tlenu [l/min]</dd></div><div class="kv"><dt>Korelacja tętna i mocy</dt><dd class="pr-r">—</dd></div></dl>
      ${prSource('Faza obciążenia testów wszystkich 18 sportowców: 9550 oddechów, dla każdego czas, tętno, moc i pobór tlenu.', 'Dane przeliczono na jeden wiersz na oddech; pominięto uderzenia serca o błędnym odstępie.')}
      <p class="note"><strong>Wyraz wolny.</strong> Kara obejmuje tylko współczynniki cech; wyraz wolny (intercept) ${K('x_0')} jej nie podlega. W macierzy kary zeruje się element odpowiadający kolumnie jedynek, więc układ równań przyjmuje postać ${K(R`(A^{\mathsf{T}}A+\lambda D)\,x=A^{\mathsf{T}}b`)}, gdzie ${K('D')} to macierz jednostkowa z ${K('D_{00}=0')}. Po standaryzacji cech wyraz wolny jest równy średniemu poborowi tlenu i nie zależy od ${K(R`\lambda`)}.</p></div>`;

  // ---------- experiment 1: two features, the cost map
  const labA = el('div', 'lab'), sideA = el('aside', 'lab-side'), mainA = el('div', 'lab-main');
  const who = Chips({ label: 'Zawodnik', aria: 'zawodnik', value: 13, options: [13, 5, 12].map(id => ({ v: id, label: 'nr ' + id })) });
  const lS = Slider({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', min: LMIN, max: LMAX, value: LMIN, log: true, sig: 3 });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Model i siła kary</h3>'; c1.append(who.el, lS.el);
  c1.append(el('small', 'fix3', 'Skala suwaka jest logarytmiczna. Najmniejsza wartość, 0.001, oznacza w praktyce brak regularyzacji, czyli zwykłą metodę najmniejszych kwadratów.'));
  const bNew = Btn('Nowa kalibracja', 'pri', () => { S.seed++; S.reps = null; calib(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; drawA(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Powtarzanie kalibracji</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(row);
  c2.append(el('small', 'fix3', `Jedna kalibracja to ${N} oddechów wylosowanych z testu wybranego zawodnika. Każda kolejna losuje inne oddechy z tego samego testu.`));
  sideA.append(c1, c2);
  const statusA = el('p', 'status'); statusA.setAttribute('role', 'status');
  const pM = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Mapa kosztu z karą w funkcji dwóch współczynników' });
  const pK = new Plot({ xlabel: R`\lambda`, ylabel: R`\kappa`, xlog: true, ylog: true, aria: 'Współczynnik uwarunkowania w funkcji parametru regularyzacji' });
  const mCard = plotCard(R`Mapa kosztu $J(x)$ <small>jeden punkt to jedna para współczynników</small>`, pM,
    legend([['star', C.black, 'minimum dla bieżącego λ'], ['line', C.green, 'droga minimum, gdy λ rośnie'], ['ring', C.red, 'współczynniki z całego testu'], ['dot', C.ink3, 'powtórzenia bez kary'], ['dot', C.green, 'powtórzenia z karą']]));
  mCard.append(el('p', 'note', 'Oś pozioma to współczynnik tętna, a pionowa to współczynnik mocy. Krzyżyk oznacza punkt zerowy, do którego kara przyciąga rozwiązanie. Czerwony pierścień to współczynniki dopasowane do wszystkich oddechów zawodnika, czyli najlepsze dostępne oszacowanie. Poziomice narysowano dla bieżącej kalibracji i bieżącego λ.'));
  const kCard = plotCard(R`Współczynnik uwarunkowania macierzy $A^{\mathsf{T}}A+\lambda I$ <small>kliknij, aby ustawić λ</small>`, pK, legend([['line', C.green, R`$\kappa$ w funkcji $\lambda$`], ['dot', C.black, 'bieżące λ']]));
  kCard.append(el('p', 'note', 'Obie osie są logarytmiczne. Współczynnik uwarunkowania maleje do 1: poziomice stają się okręgami.'));
  const plotsA = el('div', 'plots'); plotsA.append(mCard, kCard);
  const statsA = Stats([['w1', R`Współczynnik tętna $x_1$`, 'xcoef'], ['w2', R`Współczynnik mocy $x_2$`, 'xcoef'], ['nw', R`Norma $\lVert x\rVert_2$`, 'norm'], ['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['e', 'Błąd na danych kalibracyjnych', 'rmsev'], ['sd', R`Rozrzut $x_1$: bez kary | z karą`, null]]);
  mainA.append(statusA, plotsA, statsA.el); labA.append(sideA, mainA);

  const sol = (D, lam) => PM.ridge(D.G, D.b, lam);
  function calib() { S.D = draw40(S.id, M.rng(100 * S.id + S.seed)); story.querySelector('.pr-r').textContent = `${num(all(S.id).P.r, 3)} (zawodnik nr ${S.id})`; statusA.textContent = `Kalibracja na ${N} losowych oddechach zawodnika nr ${S.id}. Przesuwaj suwak i obserwuj, jak zmienia się kształt doliny oraz położenie minimum.`; drawA(); }
  function repeat() { const g = M.rng(500 + S.seed); S.reps = Array.from({ length: NREP }, () => draw40(S.id, g)); statusA.textContent = `Kalibrację powtórzono ${NREP} razy, za każdym razem na innych ${N} oddechach. Szare punkty to minima bez kary, zielone to minima z karą o bieżącej wartości λ.`; drawA(); }
  function drawA() {
    const D = S.D, lam = S.lam, w = sol(D, lam);
    const F = p => (D.G[0][0] + lam) * p[0] * p[0] + 2 * D.G[0][1] * p[0] * p[1] + (D.G[1][1] + lam) * p[1] * p[1] - 2 * (D.b[0] * p[0] + D.b[1] * p[1]) + D.yy;
    const fmin = F(w), top = Math.max(...[[VIEW[0], VIEW[2]], [VIEW[1], VIEW[2]], [VIEW[0], VIEW[3]], [VIEW[1], VIEW[3]]].map(F)), levels = Array.from({ length: 12 }, (_, j) => fmin + (top - fmin) * ((j + 1) / 13) ** 2.3);
    const path = Array.from({ length: 141 }, (_, i) => sol(D, 10 ** (-3 + 7 * i / 140)));
    pM.setView(...VIEW);
    pM.draw = q => {
      q.contour(`ridge|${S.id}|${S.seed}|${lam}`, F, levels, { n: 90 });
      if (S.reps) { q.dots(S.reps.map(R_ => sol(R_, LMIN)), { color: C.ink3, r: 2, alpha: 0.5 }); q.dots(S.reps.map(R_ => sol(R_, lam)), { color: C.green, r: 2, alpha: 0.55 }); }
      q.path(path, { color: C.green, width: 2.2 }); q.dots([[0, 0]], { shape: 'x', color: C.ink2, r: 5 });
      q.dots([all(S.id).w], { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 }); q.star(w[0], w[1]);
    };
    pM.render();
    pK.setView(LMIN, LMAX, 0.8, 600);
    pK.draw = q => { q.fn(l => PM.kappa(D.ev, l), { color: C.green, width: 2.6, n: 160 }); q.vline(lam, { dash: [5, 4] }); q.dots([[lam, PM.kappa(D.ev, lam)]], { color: C.black, r: 5.5, stroke: '#fff', lw: 1.5 }); };
    pK.render();
    const sd = l => num(PM.sdev(S.reps.map(R_ => sol(R_, l)[0])), 2);
    statsA.set({ w1: num(w[0], 3), w2: num(w[1], 3), nw: num(M.norm(w), 3), k: num(PM.kappa(D.ev, lam), 3), e: num(Math.sqrt(Math.max(0, F(w) - lam * (w[0] ** 2 + w[1] ** 2)) / N), 3) + ' l/min', sd: S.reps ? `${sd(LMIN)} | ${sd(lam)}` : '—' });
    bClr.disabled = !S.reps;
  }
  lS.oninput = v => { S.lam = v; drawA(); }; who.onchange = v => { S.id = v; S.reps = null; calib(); };
  pK.pickable(x => lS.set(Math.max(LMIN, Math.min(LMAX, x))));

  // ---------- experiment 2: twelve features, three groups of athletes
  const P12 = {}, LAMS = Array.from({ length: 57 }, (_, i) => 10 ** (-3 + i / 8));
  const prep = n => P12[n] || (P12[n] = (() => { const D = PM.vo2Split(SPLIT, n), rws = LAMS.map(l => D.at(l)); let bi = 0; rws.forEach((r, i) => { if (r.va < rws[bi].va) bi = i; }); return { D, rows: rws, best: LAMS[bi], wmax: Math.max(...rws[0].w.map(Math.abs)) }; })());
  const T = { n: 60, lam: 0.01 };
  const labB = el('div', 'lab'), sideB = el('aside', 'lab-side'), mainB = el('div', 'lab-main');
  const nC = Chips({ label: 'Liczba oddechów treningowych', aria: 'liczba oddechów treningowych', value: 60, options: [{ v: 30, label: '30' }, { v: 60, label: '60' }, { v: 300, label: '300' }] });
  const l2 = Slider({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda dla dwunastu cech', min: LMIN, max: LMAX, value: T.lam, log: true, sig: 3 });
  const bBest = Btn('Ustaw najlepsze λ', 'sm', () => { l2.set(prep(T.n).best); });
  const c3 = el('section', 'card'); c3.innerHTML = '<h3 class="card-h">Model z dwunastoma cechami</h3>'; c3.append(nC.el, l2.el, bBest);
  c3.append(el('small', 'fix3', 'Sportowców podzielono na trzy grupy po sześć osób. Z pierwszej pochodzą oddechy treningowe (zbiór treningowy), na drugiej wybiera się λ (zbiór walidacyjny), a trzecia służy wyłącznie do końcowej oceny (zbiór testowy).'));
  const feats = el('section', 'card'); feats.innerHTML = `<h3 class="card-h">Cechy modelu</h3><p class="note pr-feats">${PM.FEAT12.join(', ')}.</p><small>Wiele z nich powstało z tych samych pięciu wielkości, więc są ze sobą silnie skorelowane.</small>`;
  sideB.append(c3, feats);
  const pW = new Plot({ xlabel: R`\lambda`, ylabel: 'x_j', xlog: true, aria: 'Współczynniki dwunastu cech w funkcji parametru regularyzacji' });
  const pE = new Plot({ xlabel: R`\lambda`, ylabel: R`\text{RMSE [l/min]}`, xlog: true, aria: 'Błąd na danych treningowych i walidacyjnych w funkcji parametru regularyzacji' });
  const wCard = plotCard('Ścieżka współczynników <small>jedna linia to współczynnik jednej cechy</small>', pW, legend([['line', C.ink2, 'współczynniki dwunastu cech'], ['dash', C.ink3, 'bieżące λ']]));
  const eCard = plotCard('Błąd przewidywania <small>kliknij, aby ustawić λ</small>', pE, legend([['line', C.ink3, 'oddechy treningowe'], ['line', C.red, 'grupa walidacyjna'], ['dash', C.ink3, 'bieżące λ'], ['dash', C.green, 'najmniejszy błąd walidacyjny']]));
  eCard.append(el('p', 'note', 'Błąd walidacyjny mierzy to, co naprawdę ważne: jak model przewiduje pobór tlenu u osób, od których nie pochodzi ani jeden oddech treningowy.'));
  const plotsB = el('div', 'plots'); plotsB.append(wCard, eCard);
  const statsB = Stats([['tr', 'Błąd: oddechy treningowe', 'rmsev'], ['va', 'Błąd: grupa walidacyjna', 'rmsev'], ['te', 'Błąd: grupa testowa', 'rmsev'], ['nw', R`Norma $\lVert x\rVert_2$`, 'norm'], ['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['b', 'λ o najmniejszym błędzie walidacyjnym', null]]);
  const chal = Challenge('praktyka-regularyzacja', R`Ustaw $30$ oddechów treningowych i dobierz $\lambda$ tak, aby błąd w grupie walidacyjnej był najwyżej o $5\%$ większy od najmniejszego osiągalnego. Nie używaj przycisku „Ustaw najlepsze λ”: kieruj się kształtem czerwonej krzywej.`);
  mainB.append(plotsB, statsB.el, chal.el); labB.append(sideB, mainB);
  const COLS = () => [C.green, C.red, C.black, C.ink3, C.greenD, C.ghost];
  function drawB() {
    const P = prep(T.n), cur = P.D.at(T.lam), cols = COLS(), wm = Math.ceil(P.wmax * 1.1);
    pW.setView(LMIN, LMAX, -wm, wm);
    pW.draw = q => { q.hline(0, { color: C.line2 }); for (let j = 0; j < 12; j++) q.path(P.rows.map((r, i) => [LAMS[i], r.w[j]]), { color: cols[j % cols.length], width: 1.5, dash: j >= 6 ? [5, 3] : [] }); q.vline(T.lam, { dash: [5, 4] }); };
    pW.render();
    pE.setView(LMIN, LMAX, 0, 1);
    pE.draw = q => { q.vline(P.best, { dash: [5, 4], color: C.green, width: 1.6 }); q.vline(T.lam, { dash: [5, 4] });
      q.path(P.rows.map((r, i) => [LAMS[i], r.tr]), { color: C.ink3, width: 2.2 }); q.path(P.rows.map((r, i) => [LAMS[i], r.va]), { color: C.red, width: 2.6 });
      q.dots([[T.lam, cur.tr]], { color: C.ink3, r: 4.5, stroke: '#fff', lw: 1.5 }); q.dots([[T.lam, cur.va]], { color: C.red, r: 5, stroke: '#fff', lw: 1.5 }); };
    pE.render();
    const goal = 1.05 * prep(30).D.at(prep(30).best).va;
    chal.set(T.n === 30 && cur.va <= goal, `${T.n} oddechów treningowych${T.n === 30 ? '' : ' (ustaw 30)'}, błąd walidacyjny ${num(cur.va, 3)} l/min, cel: najwyżej ${num(goal, 3)} l/min.`);
    statsB.set({ tr: num(cur.tr, 3) + ' l/min', va: num(cur.va, 3) + ' l/min', te: num(cur.te, 3) + ' l/min', nw: num(cur.norm, 3), k: num(cur.kappa, 3), b: num(P.best, 3) });
  }
  nC.onchange = v => { T.n = v; drawB(); }; l2.oninput = v => { T.lam = v; drawB(); };
  pE.pickable(x => l2.set(Math.max(LMIN, Math.min(LMAX, x))));
  root._live = () => { const w = sol(S.D, S.lam), cur = prep(T.n).D.at(T.lam); return {
    ridgelam: `dwie cechy: $\\lambda=${tn(S.lam, 3)}$; dwanaście cech: $\\lambda=${tn(T.lam, 3)}$`, xcoef: `dwie cechy: $x_1=${tn(w[0], 3)}$, $x_2=${tn(w[1], 3)}$`, xvec: `dwie cechy: $(x_1,\\ x_2)=${tv(w, 3)}$`,
    kappa: `dwie cechy: $\\kappa=${tn(PM.kappa(S.D.ev, S.lam), 3)}$; dwanaście cech: $\\kappa=${tn(cur.kappa, 3)}$`, eigval: `dwie cechy: $\\mu_{\\min}=${tn(S.D.ev[0], 3)}$, $\\mu_{\\max}=${tn(S.D.ev[1], 3)}$`,
    norm: `dwie cechy: $\\lVert x\\rVert_2=${tn(M.norm(w), 3)}$; dwanaście cech: $${tn(cur.norm, 3)}$`, rmsev: `dwanaście cech: oddechy treningowe $${tn(cur.tr, 3)}$, grupa walidacyjna $${tn(cur.va, 3)}$, grupa testowa $${tn(cur.te, 3)}$ l/min`, nsamp: `$n=${N}$ oddechów przy dwóch cechach; $n=${T.n}$ przy dwunastu` }; };

  const D0 = draw40(13, M.rng(1301)), w0 = sol(D0, LMIN), w10 = sol(D0, 10), wAll = all(13).w, setA = l => { who.set(13, false); S.id = 13; S.seed = 1; S.reps = null; lS.set(l, false); S.lam = l; calib(); };
  const g0 = M.rng(501), R0 = Array.from({ length: NREP }, () => draw40(13, g0)), neg = R0.filter(R_ => { const w = sol(R_, LMIN); return w[0] < 0 || w[1] < 0; }).length, sd0 = l => PM.sdev(R0.map(R_ => sol(R_, l)[0]));
  const p30 = prep(30), p60 = prep(60), p300 = prep(300), at = (P, l) => P.D.at(l);
  const missions = Missions('praktyka-regularyzacja', [
    { t: 'Długa dolina', q: R`Zacznij od najmniejszego $\lambda$ i zawodnika nr 13. Obejrzyj mapę kosztu i odczytaj współczynniki. Potem kilka razy naciśnij „Nowa kalibracja”. **Zastanów się:** dlaczego dolina biegnie ukośnie? Co dzieje się z minimum, gdy zmienia się tylko wybór $${N}$ oddechów?`,
      acts: [['Bez kary', () => setA(LMIN)]],
      a: R`Wzdłuż doliny suma $x_1+x_2$ prawie się nie zmienia: zwiększenie $x_1$ można skompensować zmniejszeniem $x_2$, bo tętno i moc rosną razem (korelacja $${tn(all(13).P.r, 3)}$). Minimum pierwszej kalibracji leży w punkcie $(${tn(w0[0], 3)},\ ${tn(w0[1], 3)})$, a współczynniki dopasowane do całego testu to $(${tn(wAll[0], 3)},\ ${tn(wAll[1], 3)})$. Każda nowa kalibracja przesuwa minimum daleko wzdłuż doliny, choć zmienia się tylko to, które oddechy trafiły do próbki. Współczynnik uwarunkowania wynosi około $${tn(PM.kappa(D0.ev, 0), 2)}$. Przewidywania takich modeli są do siebie podobne, ale ich współczynników nie wolno interpretować.` },
    { t: 'Kara zaokrągla dolinę', q: R`Zwiększaj $\lambda$ i obserwuj poziomice, gwiazdkę oraz wykres współczynnika uwarunkowania. **Zastanów się:** dokąd przesuwa się minimum? Co stanie się z rozwiązaniem dla bardzo dużego $\lambda$?`,
      acts: [[R`$\lambda=1$`, () => setA(1)], [R`$\lambda=10$`, () => setA(10)], [R`$\lambda=1000$`, () => setA(1000)]],
      a: R`Kara dodaje do kosztu „miskę” o środku w zerze. Dolina staje się krótsza i bardziej okrągła, a minimum przesuwa się po zielonej linii: najpierw wzdłuż dawnej doliny, w stronę punktu o jednakowych współczynnikach, a potem prosto do zera. Dla $\lambda=10$ minimum leży w $(${tn(w10[0], 3)},\ ${tn(w10[1], 3)})$, a współczynnik uwarunkowania spada do $${tn(PM.kappa(D0.ev, 10), 3)}$. Dla bardzo dużego $\lambda$ oba współczynniki znikają i model przewiduje dla każdego oddechu średni pobór tlenu: to już niedopasowanie (underfitting).` },
    { t: 'Powtórzona kalibracja', q: R`Powtórz kalibrację ${NREP} razy, najpierw dla $\lambda=10$. Szare punkty to rozwiązania bez kary, a zielone to rozwiązania z karą. **Zastanów się:** która chmura jest bardziej rozrzucona? Gdzie leży środek zielonej chmury względem czerwonego pierścienia?`,
      acts: [[R`$\lambda=10$, ${NREP} powtórzeń`, () => { setA(10); repeat(); }], [R`$\lambda=100$, ${NREP} powtórzeń`, () => { setA(100); repeat(); }]],
      a: R`Bez kary wyniki układają się w długi pas wzdłuż doliny: rozrzut współczynnika tętna wynosi $${tn(sd0(LMIN), 2)}$, a w $${neg}$ z $${NREP}$ kalibracji jeden ze współczynników jest ujemny, czyli z modelu wynika, że większa moc albo wyższe tętno oznacza mniejszy pobór tlenu. Z karą $\lambda=10$ rozrzut maleje do $${tn(sd0(10), 2)}$, ale środek chmury nie leży w czerwonym pierścieniu: jest przesunięty w stronę punktu o jednakowych współczynnikach i w stronę zera. To cena regularyzacji: mniejszy rozrzut (wariancja) w zamian za systematyczne przesunięcie (obciążenie, bias). Dobre $\lambda$ to takie, przy którym łączny błąd jest najmniejszy.` },
    { t: 'Dwanaście cech i krzywa U', q: R`W drugim eksperymencie model ma dwanaście cech i uczy się na $60$ oddechach sześciu sportowców. Przesuwaj $\lambda$ od najmniejszej do największej wartości. **Zastanów się:** dlaczego błąd na oddechach treningowych stale rośnie, a błąd w grupie walidacyjnej najpierw maleje, a potem rośnie?`,
      acts: [['Bez kary', () => { nC.set(60); l2.set(LMIN); }], ['Najmniejszy błąd walidacyjny', () => { nC.set(60); l2.set(p60.best); }], ['Bardzo silna kara', () => { nC.set(60); l2.set(LMAX); }]],
      a: R`Kara zawsze pogarsza dopasowanie do danych treningowych, bo odciąga współczynniki od minimum błędu dopasowania. Bez kary model wykorzystuje swobodę dwunastu współczynników, aby dopasować się do szczegółów sześciu osób: błąd treningowy wynosi $${tn(at(p60, LMIN).tr, 3)}$ l/min, a u innych osób aż $${tn(at(p60, LMIN).va, 3)}$ l/min. To nadmierne dopasowanie (overfitting). Współczynnik uwarunkowania sięga $${tn(at(p60, LMIN).kappa, 2)}$, a norma wektora współczynników $${tn(at(p60, LMIN).norm, 3)}$. Dla $\lambda\approx${tn(p60.best, 2)}$ błąd walidacyjny spada do $${tn(at(p60, p60.best).va, 3)}$ l/min, a norma do $${tn(at(p60, p60.best).norm, 2)}$. Dalsze zwiększanie kary tłumi prawdziwe zależności i oba błędy rosną: to niedopasowanie. Stąd kształt litery U. Wybrany model ocenia się na końcu, jednokrotnie, w grupie testowej: tutaj $${tn(at(p60, p60.best).te, 3)}$ l/min wobec $${tn(at(p60, LMIN).te, 3)}$ l/min bez kary. Grupy testowej nie wolno używać do wyboru $\lambda$, bo ocena przestałaby być rzetelna.` },
    { t: 'Więcej oddechów czy więcej osób', q: R`Zmieniaj liczbę oddechów treningowych i za każdym razem porównaj błąd walidacyjny bez kary z najmniejszym osiągalnym. **Zastanów się:** dlaczego dziesięć razy więcej danych nie usuwa nadmiernego dopasowania?`,
      acts: [['30 oddechów', () => { nC.set(30); l2.set(LMIN); }], ['60 oddechów', () => { nC.set(60); l2.set(LMIN); }], ['300 oddechów', () => { nC.set(300); l2.set(LMIN); }]],
      a: R`Bez kary błąd walidacyjny wynosi $${tn(at(p30, LMIN).va, 3)}$, $${tn(at(p60, LMIN).va, 3)}$ i $${tn(at(p300, LMIN).va, 3)}$ l/min dla $30$, $60$ i $300$ oddechów, a z najlepszą karą odpowiednio $${tn(at(p30, p30.best).va, 3)}$, $${tn(at(p60, p60.best).va, 3)}$ i $${tn(at(p300, p300.best).va, 3)}$ l/min. Dodatkowe oddechy pochodzą od tych samych sześciu osób, więc nie mówią nic nowego o tym, czym ludzie różnią się między sobą. Model ma działać u osób, których nie badano, a o tym decyduje liczba osób, nie liczba wierszy. To ta sama zasada, zgodnie z którą na stronie o uczeniu maszynowym klasyfikator sprawdzano na innych osobach. W badaniach biomedycznych pozyskanie każdego uczestnika jest kosztowne, dlatego regularyzację stosuje się tam powszechnie.` },
  ]);
  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`Współliniowe cechy to długa dolina kosztu, a długa dolina to duży współczynnik uwarunkowania: ten sam, który w temacie 2 spowalniał metodę spadku gradientu. Kara $L_2$ dodaje $\lambda$ do przekątnej macierzy układu, dokładnie tak jak tłumienie w metodzie Levenberga–Marquardta z tematu 6. Siłę kary wybiera się na danych, których model nie widział. W uczeniu sieci neuronowych ta sama kara nazywa się zanikiem wag (weight decay) i wróci w części 5.`));
  root.append(story, el('h3', 'h-sec', 'Eksperyment 1: dwie cechy i mapa kosztu'), labA, el('h3', 'h-sec', 'Eksperyment 2: dwanaście cech i wybór λ'), labB, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  calib(); drawB();
  return { el: root };
}
