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
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Pobór tlenu jest wzorcową miarą intensywności wysiłku (jeden litr tlenu odpowiada w przybliżeniu $5$ kcal wydatku energetycznego), ale jego bezpośredni pomiar wymaga maski i analizatora gazów. Poza laboratorium chcielibyśmy szacować go z wielkości, które da się zmierzyć znacznie łatwiej: z tętna i mocy na pedałach. Przyjmujemy prosty model liniowy $x_0+x_1\cdot\text{tętno}+x_2\cdot\text{moc}$, w którym obie cechy wcześniej ustandaryzowaliśmy.

**Zapis.** Zebrane pomiary układamy w macierz $A$: każdy jej wiersz odpowiada jednemu oddechowi, pierwsza kolumna (kolumna jedynek) służy do wyznaczenia wyrazu wolnego, a kolejne kolumny zawierają cechy. Szukane współczynniki zbieramy w wektor $x$, natomiast zmierzone wartości poboru tlenu tworzą wektor $b$. Chcemy spełnić zależność $Ax\approx b$, co w metodzie najmniejszych kwadratów prowadzi do układu równań normalnych $A^{\mathsf{T}}Ax=A^{\mathsf{T}}b$.

**Problem.** Podczas testu o narastającym obciążeniu tętno rośnie równolegle z mocą. Kolumny macierzy $A$ stają się przez to niemal liniowo zależne, czyli współliniowe (collinear), bo niosą prawie tę samą informację. Dane dobrze wyznaczają sumę $x_1+x_2$, ale nie pozwalają pewnie rozdzielić, jaką część przypisać tętnu, a jaką mocy. W efekcie macierz $A^{\mathsf{T}}A$ jest źle uwarunkowana, powierzchnia funkcji kosztu tworzy wydłużoną dolinę o niemal płaskim dnie, a nawet niewielka zmiana próbki danych mocno przesuwa położenie minimum.

**Rozwiązanie.** Aby ustabilizować rozwiązanie, dodajemy do funkcji kosztu karę za duże wartości współczynników. Taki zabieg nazywamy regularyzacją grzbietową (ridge) albo karą $L_2$, a otrzymany model — regresją grzbietową (ridge regression):

$$J(x)=\lVert Ax-b\rVert_2^2+\lambda\lVert x\rVert_2^2,\qquad \lambda\ge 0$$

Siłę kary regulujemy parametrem $\lambda$. Gdy przyrównamy gradient tak zmodyfikowanej funkcji kosztu do zera, dostaniemy równania normalne z parametrem $\lambda$ dodanym na główną przekątną macierzy:

$$(A^{\mathsf{T}}A+\lambda I)\,x=A^{\mathsf{T}}b$$

**Uwarunkowanie.** Jeśli wartości własne macierzy $A^{\mathsf{T}}A$ wynoszą $\mu_i\ge 0$, to po dodaniu $\lambda I$ każda z nich rośnie dokładnie o $\lambda$. Dla źle uwarunkowanej macierzy ($\mu_{\max}>\mu_{\min}$) współczynnik uwarunkowania od razu maleje:

$$\kappa(A^{\mathsf{T}}A+\lambda I)=\frac{\mu_{\max}+\lambda}{\mu_{\min}+\lambda}$$

Co więcej, dla każdego $\lambda>0$ macierz $A^{\mathsf{T}}A+\lambda I$ jest zawsze odwracalna, więc układ ma jednoznaczne rozwiązanie nawet wtedy, gdy dwie kolumny cech są identyczne.

**Uwaga na oznaczenia.** Pamiętaj, że w temacie 6 oraz w części 1 litera $J$ oznaczała jakobian wektora reszt. Tutaj przyjmujemy konwencję z notatników wykładowych: $J(x)$ to funkcja kosztu z karą, a $x$ to wektor współczynników, czyli odpowiednik wektora wag $w$ w uczeniu maszynowym.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: test wysiłkowy</h3>
      <dl class="kvs"><div class="kv"><dt>Przebieg testu</dt><dd>moc rośnie stopniowo aż do wyczerpania</dd></div><div class="kv"><dt>Jeden wiersz danych</dt><dd>jeden oddech</dd></div><div class="kv"><dt>Wielkość przewidywana</dt><dd>pobór tlenu [l/min]</dd></div><div class="kv"><dt>Korelacja tętna i mocy</dt><dd class="pr-r">—</dd></div></dl>
      ${prSource('Faza obciążenia testów wszystkich 18 sportowców: 9550 oddechów obejmujących czas, tętno, moc i pobór tlenu.', 'Dane zagregowano do jednego wiersza na oddech; odrzucono pojedyncze błędne pomiary odstępu między uderzeniami.')}
      <p class="note"><strong>Wyraz wolny.</strong> Karą obejmujemy wyłącznie współczynniki przy cechach, natomiast wyraz wolny (intercept) ${K('x_0')} pozostaje bez kary. W tym celu w macierzy kary zerujemy element odpowiadający kolumnie jedynek, dzięki czemu układ przyjmuje postać ${K(R`(A^{\mathsf{T}}A+\lambda D)\,x=A^{\mathsf{T}}b`)}, gdzie ${K('D')} jest macierzą jednostkową z ${K('D_{00}=0')}. Dla ustandaryzowanych cech wyraz wolny jest po prostu równy średniemu poborowi tlenu w zbiorze treningowym i nie zmienia się ze zmianą ${K(R`\lambda`)}, a układ dla samych współczynników cech sprowadza się wtedy do postaci z macierzą jednostkową ${K('I')}.</p></div>`;

  // ---------- experiment 1: two features, the cost map
  const labA = el('div', 'lab'), sideA = el('aside', 'lab-side'), mainA = el('div', 'lab-main');
  const who = Chips({ label: 'Zawodnik', aria: 'zawodnik', value: 13, options: [13, 5, 12].map(id => ({ v: id, label: 'nr ' + id })) });
  const lS = Slider({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', min: LMIN, max: LMAX, value: LMIN, log: true, sig: 3 });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Model i siła kary</h3>'; c1.append(who.el, lS.el);
  c1.append(el('small', 'fix3', 'Suwak ma skalę logarytmiczną. Wartość minimalna (0.001) odpowiada praktycznie brakowi regularyzacji, czyli zwykłej metodzie najmniejszych kwadratów.'));
  const bNew = Btn('Nowa kalibracja', 'pri', () => { S.seed++; S.reps = null; calib(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; drawA(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Powtarzanie kalibracji</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(row);
  c2.append(el('small', 'fix3', `Pojedyncza kalibracja wykorzystuje ${N} losowych oddechów z testu wybranego zawodnika. Każde kolejne uruchomienie losuje nową próbkę z tego samego zapisu.`));
  sideA.append(c1, c2);
  const statusA = el('p', 'status'); statusA.setAttribute('role', 'status');
  const pM = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Mapa funkcji kosztu z karą w funkcji dwóch współczynników' });
  const pK = new Plot({ xlabel: R`\lambda`, ylabel: R`\kappa`, xlog: true, ylog: true, aria: 'Współczynnik uwarunkowania w funkcji parametru regularyzacji' });
  const mCard = plotCard(R`Mapa funkcji kosztu $J(x)$ <small>każdy punkt odpowiada jednej parze współczynników</small>`, pM,
    legend([['star', C.black, 'minimum dla bieżącego λ'], ['line', C.green, 'ścieżka minimum ze wzrostem λ'], ['ring', C.red, 'współczynniki z całego testu'], ['dash', C.ink3, 'poziomica kosztu bez kary'], ['line', C.black, 'ta sama wysokość nad minimum, z karą'], ['dot', C.ink3, 'powtórzenia bez kary'], ['dot', C.green, 'powtórzenia z karą']]));
  mCard.append(el('p', 'note', 'Oś pozioma odpowiada współczynnikowi tętna, a pionowa — współczynnikowi mocy. Krzyżyk oznacza początek układu współrzędnych (0, 0), ku któremu kara przesuwa rozwiązanie. Czerwony pierścień to współczynniki wyznaczone z całego testu zawodnika (najlepsze dostępne oszacowanie). Poziomice odpowiadają bieżącej kalibracji i aktualnej wartości λ; narysowano je na stałych wysokościach nad minimum, więc ich zagęszczenie oznacza, że dolina stała się bardziej stroma. Pogrubiona poziomica leży na tej samej wysokości co przerywana poziomica kosztu bez kary: im większe λ, tym jest krótsza i bardziej okrągła.'));
  const kCard = plotCard(R`Współczynnik uwarunkowania macierzy $A^{\mathsf{T}}A+\lambda I$ <small>kliknij wykres, aby ustawić λ</small>`, pK, legend([['line', C.green, R`$\kappa$ w funkcji $\lambda$`], ['dot', C.black, 'bieżące λ']]));
  kCard.append(el('p', 'note', 'Obie osie mają skalę logarytmiczną. Wraz ze wzrostem λ współczynnik uwarunkowania dąży do 1, a poziomice zbliżają się do okręgów.'));
  const plotsA = el('div', 'plots'); plotsA.append(mCard, kCard);
  const statsA = Stats([['w1', R`Współczynnik tętna $x_1$`, 'xcoef'], ['w2', R`Współczynnik mocy $x_2$`, 'xcoef'], ['nw', R`Norma $\lVert x\rVert_2$`, 'norm'], ['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['e', 'RMSE na danych kalibracyjnych', 'rmsev'], ['sd', R`Odchylenie std. $x_1$: bez kary | z karą`, null]]);
  mainA.append(statusA, plotsA, statsA.el); labA.append(sideA, mainA);

  const sol = (D, lam) => PM.ridge(D.G, D.b, lam);
  function calib() { S.D = draw40(S.id, M.rng(100 * S.id + S.seed)); story.querySelector('.pr-r').textContent = `${num(all(S.id).P.r, 3)} (zawodnik nr ${S.id})`; statusA.textContent = `Kalibracja na ${N} losowych oddechach zawodnika nr ${S.id}. Zmieniaj wartość λ suwakiem i obserwuj zmianę kształtu doliny oraz położenia minimum.`; drawA(); }
  function repeat() { const g = M.rng(500 + S.seed); S.reps = Array.from({ length: NREP }, () => draw40(S.id, g)); statusA.textContent = `Kalibrację powtórzono ${NREP} razy na niezależnych podzbiorach po ${N} oddechów. Szare punkty przedstawiają rozwiązania bez kary, a zielone — z karą dla bieżącej wartości λ.`; drawA(); }
  /* the contour (p - c)^T A (p - c) = h of a quadratic form, as a closed path */
  const ellipseOf = (A, c, h) => { const a = A[0][0], b = A[0][1], d = A[1][1], df = Math.hypot(a - d, 2 * b), m1 = Math.max(1e-12, (a + d - df) / 2), m2 = (a + d + df) / 2, th = 0.5 * Math.atan2(2 * b, a - d);
    const u2 = [Math.cos(th), Math.sin(th)], u1 = [-u2[1], u2[0]], r1 = Math.sqrt(h / m1), r2 = Math.sqrt(h / m2);
    return Array.from({ length: 121 }, (_, i) => { const t = i * Math.PI / 60; return [c[0] + r1 * Math.cos(t) * u1[0] + r2 * Math.sin(t) * u2[0], c[1] + r1 * Math.cos(t) * u1[1] + r2 * Math.sin(t) * u2[1]]; }); };
  function drawA() {
    const D = S.D, lam = S.lam, w = sol(D, lam);
    const F = p => (D.G[0][0] + lam) * p[0] * p[0] + 2 * D.G[0][1] * p[0] * p[1] + (D.G[1][1] + lam) * p[1] * p[1] - 2 * (D.b[0] * p[0] + D.b[1] * p[1]) + D.yy;
    const corners = [[VIEW[0], VIEW[2]], [VIEW[1], VIEW[2]], [VIEW[0], VIEW[3]], [VIEW[1], VIEW[3]]], fmin = F(w), top = Math.max(...corners.map(F));
    // Contours at fixed heights above the minimum, the same for every lambda: a steeper, rounder bowl is then seen as such.
    // (Heights rescaled to the current map would make every lambda look alike.) Above the fixed set the height doubles from line to line.
    if (!D.c0) { const w0 = sol(D, LMIN), F0 = p => D.G[0][0] * p[0] * p[0] + 2 * D.G[0][1] * p[0] * p[1] + D.G[1][1] * p[1] * p[1] - 2 * (D.b[0] * p[0] + D.b[1] * p[1]) + D.yy; D.c0 = Math.max(...corners.map(F0)) - F0(w0); }
    const levels = Array.from({ length: 12 }, (_, j) => fmin + D.c0 * ((j + 1) / 13) ** 2.3); for (let c = 2 * D.c0; c < top - fmin && levels.length < 24; c *= 2) levels.push(fmin + c);
    const path = Array.from({ length: 141 }, (_, i) => sol(D, 10 ** (-3 + 7 * i / 140)));
    pM.setView(...VIEW);
    pM.draw = q => {
      q.contour(`ridge|${S.id}|${S.seed}|${lam}`, F, levels, { n: 90 });
      if (!S.reps) { const h = D.c0 * (1 / 13) ** 2.3;   // one height, two maps: without the penalty (dashed) and with it (bold)
        q.path(ellipseOf(D.G, sol(D, 0), h), { color: C.ink3, width: 1.6, dash: [6, 4] }); q.path(ellipseOf([[D.G[0][0] + lam, D.G[0][1]], [D.G[0][1], D.G[1][1] + lam]], w, h), { color: C.black, width: 2.2 }); }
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
  c3.append(el('small', 'fix3', 'Zawodników podzieliliśmy na trzy rozłączne grupy po sześć osób. Z pierwszej grupy pochodzą oddechy służące do uczenia (zbiór treningowy), na drugiej dobieramy wartość λ (zbiór walidacyjny), a trzecią zostawiamy wyłącznie do końcowej oceny modelu (zbiór testowy).'));
  const feats = el('section', 'card'); feats.innerHTML = `<h3 class="card-h">Cechy modelu</h3><p class="note pr-feats">${PM.FEAT12.join(', ')}.</p><small>Wiele z tych cech wyznaczyliśmy z tych samych pięciu wielkości pomiarowych, dlatego są ze sobą silnie skorelowane.</small>`;
  sideB.append(c3, feats);
  const pW = new Plot({ xlabel: R`\lambda`, ylabel: 'x_j', xlog: true, aria: 'Współczynniki dwunastu cech w funkcji parametru regularyzacji' });
  const pE = new Plot({ xlabel: R`\lambda`, ylabel: R`\text{RMSE [l/min]}`, xlog: true, aria: 'Błąd na danych treningowych i walidacyjnych w funkcji parametru regularyzacji' });
  const wCard = plotCard('Ścieżka współczynników <small>każda krzywa odpowiada jednej cesze</small>', pW, legend([['line', C.ink2, 'współczynniki dwunastu cech'], ['dash', C.ink3, 'bieżące λ']]));
  const eCard = plotCard('Błąd predykcji (RMSE) <small>kliknij wykres, aby ustawić λ</small>', pE, legend([['line', C.ink3, 'zbiór treningowy'], ['line', C.red, 'zbiór walidacyjny'], ['dash', C.ink3, 'bieżące λ'], ['dash', C.green, 'najmniejszy błąd walidacyjny']]));
  eCard.append(el('p', 'note', 'Błąd walidacyjny sprawdza to, na czym naprawdę nam zależy: jak dobrze model przewiduje pobór tlenu u zupełnie innych osób, których danych nie użyto podczas uczenia.'));
  const plotsB = el('div', 'plots'); plotsB.append(wCard, eCard);
  const statsB = Stats([['tr', 'RMSE treningowy', 'rmsev'], ['va', 'RMSE walidacyjny', 'rmsev'], ['te', 'RMSE testowy', 'rmsev'], ['nw', R`Norma $\lVert x\rVert_2$`, 'norm'], ['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['b', 'Optymalne λ (walidacja)', null]]);
  const chal = Challenge('praktyka-regularyzacja', R`Ustaw $30$ oddechów treningowych i dobierz $\lambda$ tak, aby błąd walidacyjny był co najwyżej o $5\%$ większy od najmniejszego osiągalnego. Nie korzystaj z przycisku „Ustaw najlepsze λ” — kieruj się przebiegiem czerwonej krzywej.`);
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
    const cMsg = T.n !== 30 ? `Wybrano ${T.n} oddechów treningowych — w tym wyzwaniu ustaw 30 oddechów, a następnie dobierz λ tak, aby RMSE walidacyjny nie przekraczał ${num(goal, 3)} l/min.`
      : cur.va <= goal ? `Dla 30 oddechów treningowych RMSE walidacyjny wynosi ${num(cur.va, 3)} l/min i mieści się w wymaganym progu (maksymalnie ${num(goal, 3)} l/min).`
      : `Dla 30 oddechów treningowych RMSE walidacyjny wynosi obecnie ${num(cur.va, 3)} l/min, a wymagany próg to co najwyżej ${num(goal, 3)} l/min — dostosuj parametr λ.`;
    chal.set(T.n === 30 && cur.va <= goal, cMsg);
    statsB.set({ tr: num(cur.tr, 3) + ' l/min', va: num(cur.va, 3) + ' l/min', te: num(cur.te, 3) + ' l/min', nw: num(cur.norm, 3), k: num(cur.kappa, 3), b: num(P.best, 3) });
  }
  nC.onchange = v => { T.n = v; drawB(); }; l2.oninput = v => { T.lam = v; drawB(); };
  pE.pickable(x => l2.set(Math.max(LMIN, Math.min(LMAX, x))));
  root._live = () => { const w = sol(S.D, S.lam), cur = prep(T.n).D.at(T.lam); return {
    ridgelam: `dwie cechy: $\\lambda=${tn(S.lam, 3)}$; dwanaście cech: $\\lambda=${tn(T.lam, 3)}$`, xcoef: `dwie cechy: $x_1=${tn(w[0], 3)}$, $x_2=${tn(w[1], 3)}$`, xvec: `dwie cechy: $(x_1,\\ x_2)=${tv(w, 3)}$`,
    kappa: `dwie cechy: $\\kappa=${tn(PM.kappa(S.D.ev, S.lam), 3)}$; dwanaście cech: $\\kappa=${tn(cur.kappa, 3)}$`, eigval: `dwie cechy: $\\mu_{\\min}=${tn(S.D.ev[0], 3)}$, $\\mu_{\\max}=${tn(S.D.ev[1], 3)}$`,
    norm: `dwie cechy: $\\lVert x\\rVert_2=${tn(M.norm(w), 3)}$; dwanaście cech: $${tn(cur.norm, 3)}$`, rmsev: `dwanaście cech: zbiór treningowy $${tn(cur.tr, 3)}$, zbiór walidacyjny $${tn(cur.va, 3)}$, zbiór testowy $${tn(cur.te, 3)}$ l/min`, nsamp: `$n=${N}$ oddechów przy dwóch cechach; $n=${T.n}$ przy dwunastu` }; };

  const D0 = draw40(13, M.rng(1301)), w0 = sol(D0, LMIN), w10 = sol(D0, 10), wAll = all(13).w, setA = l => { who.set(13, false); S.id = 13; S.seed = 1; S.reps = null; lS.set(l, false); S.lam = l; calib(); };
  const g0 = M.rng(501), R0 = Array.from({ length: NREP }, () => draw40(13, g0)), neg = R0.filter(R_ => { const w = sol(R_, LMIN); return w[0] < 0 || w[1] < 0; }).length, sd0 = l => PM.sdev(R0.map(R_ => sol(R_, l)[0]));
  const p30 = prep(30), p60 = prep(60), p300 = prep(300), at = (P, l) => P.D.at(l);
  const missions = Missions('praktyka-regularyzacja', [
    { t: 'Wydłużona dolina', q: R`Zacznij od najmniejszej wartości $\lambda$ dla zawodnika nr 13, obejrzyj mapę funkcji kosztu i sprawdź współczynniki. Następnie kilkukrotnie kliknij „Nowa kalibracja”. **Zastanów się:** dlaczego dolina ma ukośny przebieg i dlaczego zmiana próbki $${N}$ oddechów tak silnie przesuwa minimum?`,
      acts: [['Bez kary', () => setA(LMIN)]],
      a: R`Wzdłuż dna doliny suma $x_1+x_2$ pozostaje niemal stała: wzrost współczynnika $x_1$ można skompensować spadkiem $x_2$, ponieważ tętno i moc rosną razem (korelacja $${tn(all(13).P.r, 3)}$). Dla pierwszej kalibracji minimum leży w punkcie $(${tn(w0[0], 3)},\ ${tn(w0[1], 3)})$, podczas gdy dla całego testu wynosi $(${tn(wAll[0], 3)},\ ${tn(wAll[1], 3)})$. Każde nowe losowanie próbki silnie przesuwa rozwiązanie wzdłuż doliny, gdyż współczynnik uwarunkowania wynosi około $${tn(PM.kappa(D0.ev, 0), 2)}$. Takie modele dają zbliżone predykcje, lecz ich poszczególnych współczynników nie należy interpretować fizycznie.` },
    { t: 'Wpływ kary na kształt doliny', q: R`Zwiększaj $\lambda$ i obserwuj kształt poziomic, położenie minimum oraz wykres współczynnika uwarunkowania. **Zastanów się:** w którą stronę przemieszcza się minimum i do czego dąży rozwiązanie dla bardzo dużych wartości $\lambda$?`,
      acts: [[R`$\lambda=1$`, () => setA(1)], [R`$\lambda=10$`, () => setA(10)], [R`$\lambda=1000$`, () => setA(1000)]],
      a: R`Człon kary $\lambda\lVert x\rVert_2^2$ ma kształt paraboloidy obrotowej ze środkiem w początku układu. Jego dodanie poprawia uwarunkowanie doliny, a minimum przesuwa się wzdłuż zielonej ścieżki: najpierw w stronę równych współczynników, a potem w kierunku zera. Dla $\lambda=10$ minimum przenosi się do punktu $(${tn(w10[0], 3)},\ ${tn(w10[1], 3)})$, a współczynnik uwarunkowania spada do $${tn(PM.kappa(D0.ev, 10), 3)}$. Dla bardzo dużych wartości $\lambda$ oba współczynniki dążą do zera i model zwraca dla każdego oddechu stałą wartość równą średniemu poborowi tlenu — jest to niedopasowanie (underfitting).` },
    { t: 'Powtórzona kalibracja: obciążenie i wariancja', q: R`Powtórz kalibrację ${NREP} razy, najpierw dla $\lambda=10$. Szare punkty oznaczają rozwiązania bez kary, a zielone — z karą. **Zastanów się:** która chmura punktów ma większy rozrzut i gdzie leży środek zielonej chmury względem czerwonego pierścienia?`,
      acts: [[R`$\lambda=10$, ${NREP} powtórzeń`, () => { setA(10); repeat(); }], [R`$\lambda=100$, ${NREP} powtórzeń`, () => { setA(100); repeat(); }]],
      a: R`Bez regularyzacji oszacowania układają się w długie pasmo wzdłuż doliny: odchylenie standardowe współczynnika tętna wynosi $${tn(sd0(LMIN), 2)}$, a w $${neg}$ na $${NREP}$ kalibracji jeden ze współczynników jest ujemny, co prowadziłoby do niefizycznego wniosku, że wyższa moc lub wyższe tętno obniżają pobór tlenu. Z karą $\lambda=10$ rozrzut maleje do $${tn(sd0(10), 2)}$, jednak środek zielonej chmury odsuwa się od czerwonego pierścienia w stronę równych współczynników i zera. Na tym polega kompromis regularyzacji: mniejszy rozrzut (wariancja) w zamian za systematyczne przesunięcie (obciążenie, bias). Optymalne $\lambda$ minimalizuje błąd całkowity.` },
    { t: 'Dwanaście cech i krzywa U', q: R`W drugim eksperymencie model wykorzystuje dwanaście cech i jest uczony na $60$ oddechach sześciu zawodników. Przesuwaj $\lambda$ od najmniejszej do największej wartości. **Zastanów się:** dlaczego błąd treningowy rośnie monotonicznie, podczas gdy błąd walidacyjny najpierw maleje, a potem rośnie?`,
      acts: [['Bez kary', () => { nC.set(60); l2.set(LMIN); }], ['Najmniejszy błąd walidacyjny', () => { nC.set(60); l2.set(p60.best); }], ['Bardzo silna kara', () => { nC.set(60); l2.set(LMAX); }]],
      a: R`Człon kary zawsze pogarsza dopasowanie na zbiorze treningowym, ponieważ odciąga współczynniki od minimum czystego błędu dopasowania. Bez regularyzacji model wykorzystuje dwanaście współczynników cech, aby dopasować się do specyfiki zaledwie sześciu zawodników: RMSE treningowy wynosi $${tn(at(p60, LMIN).tr, 3)}$ l/min, ale na zbiorze walidacyjnym rośnie aż do $${tn(at(p60, LMIN).va, 3)}$ l/min (nadmierne dopasowanie, overfitting). Współczynnik uwarunkowania sięga wówczas $${tn(at(p60, LMIN).kappa, 2)}$, a norma wektora współczynników $${tn(at(p60, LMIN).norm, 3)}$. Dla $\lambda\approx${tn(p60.best, 2)}$ błąd walidacyjny spada do $${tn(at(p60, p60.best).va, 3)}$ l/min, a norma do $${tn(at(p60, p60.best).norm, 2)}$. Dalsze zwiększanie kary tłumi rzeczywiste zależności i oba błędy rosną (niedopasowanie), tworząc charakterystyczną krzywą U. Wybrany model ocenia się na końcu jednokrotnie na zbiorze testowym: tutaj RMSE spada z $${tn(at(p60, LMIN).te, 3)}$ do $${tn(at(p60, p60.best).te, 3)}$ l/min. Zbioru testowego nie wolno używać do doboru $\lambda$, aby końcowa ocena pozostała obiektywna.` },
    { t: 'Więcej próbek czy więcej badanych osób', q: R`Zmieniaj liczbę oddechów treningowych i w każdym wariancie porównuj błąd walidacyjny bez kary z najmniejszym osiągalnym. **Zastanów się:** dlaczego dziesięciokrotne zwiększenie liczby próbek nie usuwa nadmiernego dopasowania?`,
      acts: [['30 oddechów', () => { nC.set(30); l2.set(LMIN); }], ['60 oddechów', () => { nC.set(60); l2.set(LMIN); }], ['300 oddechów', () => { nC.set(300); l2.set(LMIN); }]],
      a: R`Bez kary błąd walidacyjny wynosi odpowiednio $${tn(at(p30, LMIN).va, 3)}$, $${tn(at(p60, LMIN).va, 3)}$ i $${tn(at(p300, LMIN).va, 3)}$ l/min dla $30$, $60$ i $300$ oddechów, a z optymalną regularyzacją — $${tn(at(p30, p30.best).va, 3)}$, $${tn(at(p60, p60.best).va, 3)}$ i $${tn(at(p300, p300.best).va, 3)}$ l/min. Dodatkowe oddechy pochodzą wciąż od tych samych sześciu zawodników, więc nie wnoszą informacji o zmienności międzyosobniczej. O zdolności uogólniania (generalizacji) na nowych pacjentów czy sportowców decyduje liczba badanych osób, a nie sama liczba zarejestrowanych pomiarów — z tego samego powodu na stronie o uczeniu maszynowym klasyfikator testowano na nowych osobach. Ponieważ w badaniach biomedycznych pozyskanie każdego uczestnika jest kosztowne, regularyzację stosuje się tam powszechnie.` },
  ]);
  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`Współliniowe cechy przekładają się na wydłużoną dolinę funkcji kosztu (o bardzo małej krzywiźnie wzdłuż dna) i duży współczynnik uwarunkowania — dokładnie taki sam, który w temacie 2 spowalniał metodę spadku gradientu. Regularyzacja grzbietowa ($L_2$) dodaje $\lambda$ na główną przekątną macierzy układu, podobnie jak tłumienie w metodzie Levenberga–Marquardta (temat 6), z tą różnicą, że zostaje w układzie na stałe. Siłę kary $\lambda$ dobieramy zawsze na zbiorze walidacyjnym, a nie na danych treningowych. Przy uczeniu sieci neuronowych metodą SGD tę samą karę spotkasz pod nazwą zaniku wag (weight decay), a my wrócimy do niej jeszcze w części 5 przy regresji logistycznej.`));
  root.append(story, el('h3', 'h-sec', 'Eksperyment 1: dwie cechy i mapa funkcji kosztu'), labA, el('h3', 'h-sec', 'Eksperyment 2: dwanaście cech i wybór λ'), labB, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  calib(); drawB();
  return { el: root };
}
