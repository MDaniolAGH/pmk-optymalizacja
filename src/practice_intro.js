/* =====================================================================
   Page "Optymalizacja w praktyce", introduction (#praktyka): one story that links the five parts
   with one another and with the methods of the earlier laboratory.
   - the story: five questions, each with what is already known, what is new and one number from the measured data,
   - one experiment: a quadratic valley whose shape decides the number of gradient steps, the uncertainty of the weights
     and what the penalty changes (numerics: PM.valley),
   - a table of the ideas that return.
   Every number quoted from the data is computed here with the same functions and settings as in the parts themselves.
   ===================================================================== */
function PrIntro() {
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-intro';
  root.append(el('h2', 'pr-h', `<i>Wprowadzenie</i>${prPart('wprowadzenie').title}`));
  const T = (id, txt) => `<a href="#${id}">${txt}</a>`, Pt = (id, txt) => `<a href="#${PRACTICE.id}-${id}">${txt}</a>`;

  // ---------- numbers from the measured data
  const d16 = PM.recSlice(16), f16 = PM.hrFit(d16.t, d16.y, [80, 100], d16.y0), d60 = PM.recSlice(16, 60), f60 = PM.hrFit(d60.t, d60.y, [80, 100], d60.y0);
  const r13 = PM.pairProblem(PM.rowsOf(13)).r;
  const V12 = PM.vo2Split(6, 60), va0 = V12.at(1e-3).va, vaB = Math.min(...Array.from({ length: 57 }, (_, i) => V12.at(10 ** (-3 + i / 8)).va));
  const SG = PM.vo2Sgd(), e32 = PM.sgdRun(SG, { batch: 32, lr: 0.05, epochs: 1, seed: 41 }).hist[1] - SG.lstar, eN = PM.sgdRun(SG, { batch: SG.n, lr: 0.05, epochs: 20, seed: 41 }).hist[20] - SG.lstar;
  const sig = WISDM.demo[0].jog.filter(r => r[0] < 5), FP = PM.freqProblem(sig.map(r => r[0]), sig.map(r => Math.hypot(r[1], r[2], r[3])));
  const TE = WISDM.test, YT = TE.map(r => r[4]), pr = PM.logistic(WISDM.train, [0, 1, 2, 3], 0).prob(TE), auc = PM.roc(pr, YT).auc, cm = PM.confusion(pr, YT, 0.5), aucL = PM.roc(PM.logistic(WISDM.train, [0, 1, 2, 3], 0.01).prob(TE), YT).auc;

  // ---------- where we come from, and the data
  const top = el('div', 'intro-top');
  top.innerHTML = `<div class="prose">${md(R`**Punkt wyjścia.** W Laboratorium 7 każda metoda robiła to samo: w bieżącym punkcie zastępowała funkcję kosztu prostszym modelem i przechodziła do jego minimum. Model liniowy dał metodę spadku gradientu, model kwadratowy dał metodę Newtona, a przybliżenie hesjanu macierzą $J^{\mathsf{T}}J$ dało metodę Gaussa–Newtona. Optymalizator zwracał punkt i na tym kończył pracę.

**O co nie pytaliśmy.** Funkcja kosztu była dana, a znalezione minimum przyjmowaliśmy za wynik. W praktyce funkcja kosztu powstaje z pomiarów, a pomiary zawierają szum, bywa ich za mało albo bardzo dużo i często kilka z nich mierzy prawie to samo. Znalezienie minimum jest wtedy dopiero początkiem pracy. Pozostaje pięć pytań; każdemu z nich odpowiada jedna część tego laboratorium.

**Jedna historia.** Sportowiec wykonuje test na rowerze stacjonarnym: obciążenie rośnie aż do odmowy kontynuowania wysiłku, a potem następuje odpoczynek. Z zapisu chcemy odczytać, jak szybko tętno wraca do normy, a następnie nauczyć model szacowania poboru tlenu z tętna i mocy. W drugiej scenie zegarek na nadgarstku ma podać kadencję biegu i odróżnić bieg od marszu. Pytania układają się w łańcuch: odpowiedź na każde z nich odsłania następne.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane w tym laboratorium</h3>
      <dl class="pr-kvs"><div><dt>Części 1–3</dt><dd>Test wysiłkowy 18 młodych sportowców na rowerze stacjonarnym: tętno, moc i pobór tlenu, razem ${SG.n} oddechów.</dd></div><div><dt>Części 4–5</dt><dd>Przyspieszenie nadgarstka w marszu i biegu, zapisane przez zegarek.</dd></div></dl>
      <p class="note">Wszystkie liczby w tym wprowadzeniu pochodzą z tych danych i są obliczane w przeglądarce tymi samymi funkcjami co w poszczególnych częściach. Źródła i licencje obu zbiorów podano w częściach, które z nich korzystają.</p>
      <p class="pr-maplink"><a href="#mapa">Mapa powiązań wszystkich tematów →</a></p></div>`;

  // ---------- the story
  const STORY = [
    { id: 'niepewnosc',
      sit: R`Po wysiłku tętno wraca do poziomu spoczynkowego. Do zapisu dopasowujemy krzywą wykładniczą o dwóch parametrach: stałej czasowej $\tau$ i poziomie końcowym $y_{\infty}$. Optymalizator zwraca dwie liczby i nic nie mówi o tym, na ile są pewne.`,
      known: R`Macierz $J^{\mathsf{T}}J$ z metody Gaussa–Newtona (${T('gauss-newton', 'temat 6')}). Opisuje krzywiznę doliny kosztu i wyznacza krok.`,
      fresh: R`Ta sama macierz, odwrócona i pomnożona przez wariancję szumu, jest macierzą kowariancji parametrów $\Sigma$. Ostra dolina oznacza małą niepewność, a płaska dużą. Gotowa funkcja <code>curve_fit</code> zwraca tę macierz (<code>pcov</code>) razem z oszacowanymi parametrami $\hat{\theta}$ (<code>popt</code>).`,
      data: R`Zawodnik nr 16: $\tau=${tn(f16.p[0], 3)}\pm${tn(f16.se[0], 2)}$ s z całego zapisu, ale $${tn(f60.p[0], 3)}\pm${tn(f60.se[0], 2)}$ s z samej pierwszej minuty.`,
      next: R`Tutaj dolina była płaska, bo zapis był za krótki, i pomagał dłuższy pomiar. Co zrobić, gdy jej płaskość wynika z samej natury danych?` },
    { id: 'regularyzacja',
      sit: R`Pobór tlenu, wzorcową miarę wysiłku, chcemy szacować z tętna i mocy. W teście o rosnącym obciążeniu obie wielkości rosną razem (korelacja $${tn(r13, 3)}$ u zawodnika nr 13), więc dane nie rozstrzygają, której z nich przypisać efekt.`,
      known: R`Współczynnik uwarunkowania $\kappa$ i długa dolina, która spowalniała spadek gradientu (${T('spadek', 'temat 2')}). Tłumienie w metodzie Levenberga–Marquardta, czyli $\lambda$ dodane do przekątnej macierzy (${T('gauss-newton', 'temat 6')}).`,
      fresh: R`Regularyzacja grzbietowa, czyli kara za duże współczynniki, jest tym samym $\lambda$ na przekątnej, tym razem pozostawionym na stałe. Stabilizuje rozwiązanie kosztem jego systematycznego przesunięcia. Siłę kary wybiera się na danych osób, których model nie widział: po raz pierwszy o wyborze nie decyduje koszt na danych treningowych.`,
      data: R`Dwanaście cech i $60$ oddechów sześciu osób: błąd u innych osób spada z $${tn(va0, 2)}$ do $${tn(vaB, 2)}$ l/min.`,
      next: R`Współczynniki obliczyliśmy wprost z układu równań normalnych. Dla modeli nieliniowych i bardzo dużych zbiorów danych takiej drogi nie ma i pozostaje spadek gradientu. Jak go prowadzić, gdy jeden gradient wymaga przejścia przez wszystkie pomiary?` },
    { id: 'paczki',
      sit: R`Ten sam model uczymy teraz iteracyjnie na wszystkich $${SG.n}$ oddechach. Rozwiązanie dokładne jest znane, więc dla każdego przebiegu widać, jak daleko jest od minimum.`,
      known: R`Krok spadku gradientu i granica stabilności $2/L$ (${T('spadek', 'temat 2')}). Gradient szacowany z paczki danych (${T('ml', 'strona o uczeniu maszynowym')}).`,
      fresh: R`Strata jest średnią po próbkach, więc jej gradient również. Średnia z paczki $\mathcal{B}$ kosztuje mniej, a przeciętnie wskazuje ten sam kierunek: w jednej epoce wykonuje się $n/|\mathcal{B}|$ kroków zamiast jednego. Ceną jest szum gradientu, a warunkiem tasowanie danych.`,
      data: R`Paczki po $32$ oddechy: po jednej epoce nadwyżka straty nad minimum wynosi $${tn(e32, 2)}$. Spadek z pełnym gradientem: po dwudziestu epokach wciąż $${tn(eN, 2)}$. Przyczyną jest długa dolina z części 2.`,
      next: R`Dotąd dolina była jedna i każda droga w dół prowadziła do tego samego minimum. Co się dzieje, gdy dolin jest wiele?` },
    { id: 'minima',
      sit: R`Zegarek ma podać kadencję biegu, czyli częstotliwość sinusoidy dopasowanej do sygnału przyspieszenia. Częstotliwość występuje wewnątrz funkcji sinus, dlatego koszt nie ma jednej doliny: w pięciosekundowym zapisie jest ich $${FP.mins.length}$.`,
      known: R`Funkcja z dwiema dolinami, na której wynik metody Newtona zależał od punktu startowego (${T('newton', 'temat 5')}). Każda metoda z Laboratorium 7 widzi tylko otoczenie bieżącego punktu.`,
      fresh: R`Optymalizator lokalny schodzi do najbliższej doliny. Strategia wielu startów (multi-start) uruchamia go z $m$ losowych punktów i wybiera najlepszy wynik. Ograniczenia pudełkowe (bounds) zawężają poszukiwania do wartości fizycznie możliwych.`,
      data: R`Jeden losowy start trafia do najgłębszej doliny z prawdopodobieństwem $${tn(FP.best.share, 2)}$. Pozostałe przebiegi kończą się w minimum lokalnym, w którym gradient jest równy zeru, a więc bez żadnego ostrzeżenia.`,
      next: R`Model jest dopasowany, a jego parametry sprawdzone. Zostaje pytanie o decyzje, które zapadają na jego podstawie.` },
    { id: 'klasyfikator',
      sit: R`Zegarek odróżnia bieg od marszu. Regresja logistyczna zwraca prawdopodobieństwo, a użytkownik potrzebuje decyzji: tak albo nie.`,
      known: R`Klasyfikator uczony metodą spadku gradientu (${T('ml', 'strona o uczeniu maszynowym')}). Kara $L_2$ z ${Pt('regularyzacja', 'części 2')}.`,
      fresh: R`Optymalizator minimalizuje funkcję straty, a w zastosowaniu liczą się błędy dwóch rodzajów: przeoczenia i fałszywe alarmy. O ich proporcji rozstrzyga próg decyzji, który wybiera się po zakończeniu uczenia. Krzywa ROC i pole AUC oceniają model dla wszystkich progów naraz.`,
      data: R`Model z czterema cechami, sprawdzany na osobach spoza danych treningowych: $\text{AUC}=${tn(auc, 3)}$ bez kary i $${tn(aucL, 3)}$ z karą $\lambda=0.01$. Bez kary, przy progu $0.5$:${plN(cm.fn, 'przeoczenie', 'przeoczenia', 'przeoczeń')} i ${plN(cm.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}.`,
      next: R`Historia zaczęła się od pytania, na ile ufać dwóm liczbom, a kończy się tym samym pytaniem zadanym całemu modelowi: jak sprawdzi się na danych, których nie widział?` },
  ];
  const story = el('ol', 'story');
  story.innerHTML = STORY.map((s, i) => { const p = prPart(s.id); return `<li class="st"><span class="st-n" aria-hidden="true">${p.n}</span><div class="st-b">
      <h3><a href="#${PRACTICE.id}-${p.id}">${p.title}</a><span class="tag">Część ${p.n} | ${p.tab}</span></h3>
      <p class="st-s">${mdi(s.sit)}</p>
      <dl class="st-g"><div><dt>Znasz z Laboratorium 7</dt><dd>${mdi(s.known)}</dd></div><div><dt>Nowe</dt><dd>${mdi(s.fresh)}</dd></div><div><dt>Na danych</dt><dd>${mdi(s.data)}</dd></div></dl>
      <p class="st-next"><b>${i < STORY.length - 1 ? 'Pytanie, które pozostaje.' : 'Zamknięcie.'}</b> ${mdi(s.next)}</p></div></li>`; }).join('');

  // ---------- experiment: one valley, three consequences
  const VIEW = [-0.6, 1.8, -0.9, 1.5], S = { c: 0.9, lam: 0 }, gz = M.rng(7), Z = Array.from({ length: 160 }, () => [gz.n(), gz.n()]);
  const lead = el('div', 'prose pr-wide', md(R`Trzy z pięciu pytań mają wspólne źródło: kształt doliny kosztu. Poniższy eksperyment pokazuje go w najprostszym zadaniu, w którym wszystko da się obliczyć dokładnie. Model liniowy ma dwa współczynniki, $x_1$ i $x_2$, a jego dwie cechy są po standaryzacji skorelowane w stopniu, który ustawiasz suwakiem. Funkcja kosztu z karą to $J(x)=\lVert Ax-b\rVert_2^2+\lambda\lVert x\rVert_2^2$, a jej krzywizny to wartości własne macierzy $A^{\mathsf{T}}A+\lambda I$. Oba wykresy pokazują tę samą dolinę: lewy tak, jak widzi ją optymalizator, prawy tak, jak widzi ją osoba, która pyta o wiarygodność wyniku.`));
  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const cS = Slider({ label: 'Korelacja dwóch cech', aria: 'korelacja dwóch cech', min: 0, max: 0.99, step: 0.01, value: S.c });
  const lC = Chips({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', value: 0, options: [0, 1, 10, 100].map(v => ({ v, label: String(v) })) });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Kształt doliny</h3>'; c1.append(cS.el, lC.el);
  c1.append(el('small', 'fix3', 'Korelacja 0 oznacza cechy niezależne, a korelacja bliska 1 cechy, które mierzą prawie to samo. Wartość λ = 0 to zwykła metoda najmniejszych kwadratów.'));
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Założenia</h3><p class="note pr-feats">' + mdi(R`Sto pomiarów, prawdziwe współczynniki $(0.7,\ 0.3)$, szum pomiaru o odchyleniu standardowym $0.5$. Spadek gradientu rozpoczyna się w punkcie $(-0.3,\ 0.1)$, ma krok równy odwrotności największej krzywizny i kończy się, gdy odległość od minimum spadnie poniżej $0.01$.`) + '</p>';
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pG = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Droga metody spadku gradientu na mapie kosztu' });
  const pU = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Rozrzut dopasowanych współczynników przy powtarzaniu pomiaru' });
  const gCard = plotCard('Optymalizacja <small>droga metody spadku gradientu</small>', pG, legend([['dot', C.black, 'punkt startowy'], ['line', C.green, 'kolejne kroki'], ['star', C.black, 'minimum kosztu'], ['ring', C.red, 'współczynniki prawdziwe']]));
  const uCard = plotCard('Wiarygodność <small>minima dla 160 powtórzeń pomiaru</small>', pU, legend([['dot', C.ink3, 'minimum jednego powtórzenia'], ['line', C.red, 'obszar jednego i dwóch odchyleń'], ['star', C.black, 'minimum bez szumu'], ['ring', C.red, 'współczynniki prawdziwe']]));
  const plots = el('div', 'plots'); plots.append(gCard, uCard);
  const stats = Stats([['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['gd', 'Kroki spadku gradientu', null], ['nw', 'Kroki metody Newtona', null], ['sa', 'Rozrzut wzdłuż doliny', null], ['sb', 'Rozrzut w poprzek doliny', null], ['bi', 'Przesunięcie minimum', null]]);
  main.append(status, plots, stats.el); lab.append(side, main);
  const ring = { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 };
  function draw() {
    const V = PM.valley(S.c, S.lam), fmin = V.F(V.wmin), topF = Math.max(...[[VIEW[0], VIEW[2]], [VIEW[1], VIEW[2]], [VIEW[0], VIEW[3]], [VIEW[1], VIEW[3]]].map(V.F));
    const levels = Array.from({ length: 12 }, (_, j) => fmin + (topF - fmin) * ((j + 1) / 13) ** 2.3), key = `valley|${S.c}|${S.lam}`;
    const at = (a, b) => [V.wmin[0] + a * V.sd[0] * V.U[0][0] + b * V.sd[1] * V.U[1][0], V.wmin[1] + a * V.sd[0] * V.U[0][1] + b * V.sd[1] * V.U[1][1]];
    const ell = k => Array.from({ length: 73 }, (_, i) => at(k * Math.cos(i * Math.PI / 36), k * Math.sin(i * Math.PI / 36)));
    pG.setView(...VIEW);
    pG.draw = q => { q.contour(key, V.F, levels, { n: 90 }); q.path(V.path, { color: C.green, width: 2.2 }); q.dots(V.path.slice(1, 40), { color: C.green, r: 2.4 }); q.dots([V.x0], { color: C.black, r: 5, stroke: '#fff', lw: 1.5 }); q.dots([V.wt], ring); q.star(V.wmin[0], V.wmin[1]); };
    pG.render();
    pU.setView(...VIEW);
    pU.draw = q => { q.contour(key, V.F, levels, { n: 90 }); q.dots(Z.map(z => at(z[0], z[1])), { color: C.ink3, r: 2, alpha: 0.6 }); q.path(ell(1), { color: C.red, width: 1.8 }); q.path(ell(2), { color: C.red, width: 1.2, dash: [5, 4] }); q.dots([V.wt], ring); q.star(V.wmin[0], V.wmin[1]); };
    pU.render();
    stats.set({ k: num(V.kappa, 3), gd: String(V.steps), nw: '1', sa: num(V.sd[0], 2), sb: num(V.sd[1], 2), bi: V.bias < 1e-9 ? '0' : num(V.bias, 2) });
    status.textContent = V.kappa < 1.005 ? 'Dolina jest okrągła: krzywizna jest jednakowa we wszystkich kierunkach.'
      : `W poprzek doliny koszt rośnie ${num(V.kappa, 3)} razy szybciej niż wzdłuż niej. Wzdłuż doliny suma współczynników prawie się nie zmienia, zmienia się ich różnica.`;
    live = V;
  }
  let live = null;
  cS.oninput = v => { S.c = v; draw(); }; lC.onchange = v => { S.lam = v; draw(); };
  const set = (c, lam) => { cS.set(c, false); lC.set(lam, false); S.c = c; S.lam = lam; draw(); };
  root._live = () => ({ kappa: `$\\kappa=${tn(live.kappa, 3)}$`, ridgelam: `$\\lambda=${S.lam}$`, eigval: `$\\mu_{\\min}=${tn(live.mu[0], 3)}$, $\\mu_{\\max}=${tn(live.mu[1], 3)}$`, xvec: `minimum kosztu: $(x_1,\\ x_2)=${tv(live.wmin, 3)}$`, nsamp: '$n=100$ pomiarów' });

  const A = PM.valley(0, 0), B0 = PM.valley(0.98, 0), B1 = PM.valley(0.98, 1), B10 = PM.valley(0.98, 10), B100 = PM.valley(0.98, 100);
  const missions = Missions('praktyka-wprowadzenie', [
    { t: 'Okrągła dolina', q: R`Ustaw korelację $0$ i $\lambda=0$. **Zastanów się:** ile kroków potrzebuje metoda spadku gradientu? Jaki kształt ma chmura wyników powtarzanego pomiaru?`,
      acts: [['Cechy niezależne', () => set(0, 0)]],
      a: R`Gdy cechy są niezależne, krzywizna doliny jest jednakowa we wszystkich kierunkach i współczynnik uwarunkowania wynosi $1$. Gradient wskazuje wtedy prosto na minimum, więc krok o długości równej odwrotności krzywizny trafia w nie od razu: wystarcza $${A.steps}$ krok. Chmura wyników jest kołem o promieniu około $${tn(A.sd[0], 2)}$: oba współczynniki są wyznaczone równie dokładnie i niezależnie od siebie. To przypadek wzorcowy. Dane rzeczywiste, w których cechy pochodzą z tego samego badania, zwykle znacznie od niego odbiegają.` },
    { t: 'Jedna przyczyna, trzy skutki', q: R`Zwiększ korelację do $0.98$. **Zastanów się:** co stało się z drogą spadku gradientu? Dlaczego chmura wyników wydłużyła się akurat wzdłuż doliny? Co łączy oba wykresy?`,
      acts: [['Cechy prawie jednakowe', () => set(0.98, 0)]],
      a: R`Krzywizna w poprzek doliny wynosi teraz $${tn(B0.mu[1], 3)}$, a wzdłuż niej tylko $${tn(B0.mu[0], 3)}$, więc $\kappa=${tn(B0.kappa, 3)}$. Z tej jednej liczby wynikają trzy skutki.

**Spadek gradientu.** Długość kroku jest ograniczona przez kierunek stromy. Pierwszy krok przenosi punkt na dno doliny, a potem każdy kolejny usuwa tylko $1/\kappa$ pozostałej odległości: potrzeba $${B0.steps}$ kroków zamiast jednego. To reguła z tematu 2.

**Metody Newtona i Gaussa–Newtona.** Dzielą gradient przez krzywiznę, więc nadal trafiają w minimum jednym krokiem. Płacą za to rozwiązaniem układu równań, który przy dużym $\kappa$ jest wrażliwy na błędy zaokrągleń (tematy 5 i 6).

**Niepewność.** W płaskim kierunku koszt prawie się nie zmienia, więc szum pomiaru swobodnie przesuwa minimum wzdłuż doliny. Rozrzut współczynników wynosi tam $${tn(B0.sd[0], 2)}$, a w poprzek doliny $${tn(B0.sd[1], 2)}$. Suma współczynników jest wyznaczona dokładnie, ich różnica prawie wcale.

Macierz, która wyznacza krok, po odwróceniu opisuje więc niepewność wyniku. Z tego korzysta część 1, a część 2 pokazuje, z czego wynika płaska dolina w danych.` },
    { t: 'λ na przekątnej', q: R`Zostaw korelację $0.98$ i włączaj coraz silniejszą karę. **Zastanów się:** co zyskujesz, a co tracisz? Dokąd przesuwa się gwiazdka?`,
      acts: [[R`$\lambda=1$`, () => set(0.98, 1)], [R`$\lambda=10$`, () => set(0.98, 10)], [R`$\lambda=100$`, () => set(0.98, 100)]],
      a: R`Kara dodaje $\lambda$ do obu krzywizn. W kierunku stromym zmienia to niewiele, a w płaskim bardzo dużo. Dla $\lambda=10$ współczynnik uwarunkowania spada z $${tn(B0.kappa, 3)}$ do $${tn(B10.kappa, 3)}$, spadek gradientu potrzebuje $${B10.steps}$ kroków zamiast $${B0.steps}$, a rozrzut współczynników wzdłuż doliny maleje z $${tn(B0.sd[0], 2)}$ do $${tn(B10.sd[0], 2)}$.

Ceną jest przesunięcie: minimum odsuwa się od współczynników prawdziwych o $${tn(B10.bias, 2)}$, w stronę punktu o jednakowych współczynnikach i w stronę zera. Dla $\lambda=1$ przesunięcie wynosi $${tn(B1.bias, 2)}$, a dla $\lambda=100$ już $${tn(B100.bias, 2)}$, czyli więcej niż rozrzut, który kara miała usunąć ($${tn(B0.sd[0], 2)}$). Dobre $\lambda$ leży pomiędzy i nie da się go odczytać z kosztu na danych treningowych: trzeba je wybrać na danych, których model nie widział.

W metodzie Levenberga–Marquardta (temat 6) to samo $\lambda$ pojawia się tylko na czas iteracji i maleje, gdy kolejne kroki zmniejszają koszt, więc nie przesuwa rozwiązania. W regularyzacji zostaje na stałe i zmienia zadanie. Tym zajmuje się część 2.` },
  ]);

  // ---------- ideas that return
  const ideas = el('div', 'tblw');
  ideas.innerHTML = `<table class="tbl pr-tools pr-ideas"><thead><tr><th>Idea</th><th>W Laboratorium 7</th><th>W Laboratorium 8</th></tr></thead><tbody>${[
    [R`**Krzywizna doliny kosztu**, czyli macierze $J^{\mathsf{T}}J$ i $A^{\mathsf{T}}A$`,
      R`Wyznacza krok metod Newtona i Gaussa–Newtona (${T('newton', 'tematy 5')} i ${T('gauss-newton', '6')}). Iloraz największej i najmniejszej krzywizny, $\kappa$, decyduje o liczbie kroków spadku gradientu (${T('spadek', 'temat 2')}).`,
      R`Po odwróceniu daje niepewność parametrów (${Pt('niepewnosc', 'część 1')}). Współliniowe cechy to krzywizna bliska zeru (${Pt('regularyzacja', 'część 2')}). Duże $\kappa$ spowalnia spadek z pełnym gradientem (${Pt('paczki', 'część 3')}).`],
    [R`**$\lambda$ dodane do przekątnej macierzy**`,
      R`Tłumienie w metodzie Levenberga–Marquardta: zabezpiecza krok i maleje, gdy kolejne kroki zmniejszają koszt (${T('gauss-newton', 'temat 6')}).`,
      R`Kara $L_2$ za duże współczynniki i wagi: zostaje na stałe i zmienia rozwiązanie (${Pt('regularyzacja', 'części 2')} i ${Pt('klasyfikator', '5')}).`],
    [R`**Metoda widzi tylko otoczenie punktu**`,
      R`Długość kroku trzeba dobrać (${T('spadek', 'tematy 2')} i ${T('armijo', '4')}). Na funkcji z dwiema dolinami wynik zależy od punktu startowego (${T('newton', 'temat 5')}).`,
      R`Dopasowanie krzywej wymaga punktu startowego (${Pt('niepewnosc', 'część 1')}). Gdy dolin jest wiele, potrzeba wielu startów (${Pt('minima', 'część 4')}).`],
    [R`**Gradient jest średnią po pomiarach**`,
      R`Klasyfikator z zegarka uczony na paczkach danych (${T('ml', 'strona o uczeniu maszynowym')}).`,
      R`Paczka, epoka i tasowanie (${Pt('paczki', 'część 3')}). Szum gradientu pomaga opuszczać płytkie doliny (${Pt('minima', 'część 4')}).`],
    [R`**Mały koszt na danych treningowych nie jest jeszcze oceną modelu**`,
      R`Minimum kosztu było wynikiem. Jeden wyjątek: klasyfikator z zegarka sprawdzany na innych osobach (${T('ml', 'strona o uczeniu maszynowym')}).`,
      R`Niepewność mówi, co zmieniłby powtórzony pomiar (${Pt('niepewnosc', 'część 1')}). Siłę kary wybiera się na osobach spoza danych treningowych (${Pt('regularyzacja', 'część 2')}). Próg decyzji i krzywa ROC oceniają model po zakończeniu uczenia (${Pt('klasyfikator', 'część 5')}).`],
  ].map(r => `<tr>${r.map(c => `<td>${mdi(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`Laboratorium 8 nie wprowadza nowych metod minimalizacji. Pokazuje, co zrobić z ich wynikiem: ocenić jego niepewność, ustabilizować go, gdy dane go nie wyznaczają, obliczyć go taniej, gdy danych jest dużo, sprawdzić, czy nie jest tylko lokalny, i ocenić decyzje, które z niego wynikają. Każda z pięciu części zaczyna się od ramki „Na czym to się opiera”, która wskazuje miejsce w Laboratorium 7, do którego warto wrócić.`));
  root.append(top, el('h3', 'h-sec', 'Jedna historia w pięciu pytaniach'), story, el('h3', 'h-sec', 'Eksperyment: jedna dolina, trzy skutki'), lead, lab,
    el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, el('h3', 'h-sec', 'Pięć idei, które wracają'), ideas, next);
  draw();
  return { el: root };
}
