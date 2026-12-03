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
  top.innerHTML = `<div class="prose">${md(R`**Od czego zaczynamy.** Na Laboratorium 7 wszystkie poznane algorytmy działały według tej samej zasady: w bieżącym punkcie zastępowaliśmy funkcję kosztu prostszym modelem lokalnym i przechodziliśmy do jego minimum. Przybliżenie liniowe doprowadziło nas do metody spadku gradientu, kwadratowe dało metodę Newtona, a przybliżenie hesjanu macierzą $J^{\mathsf{T}}J$ pozwoliło sformułować metodę Gaussa–Newtona. Gdy optymalizator wyznaczył minimum, zadanie uznawaliśmy za zakończone.

**Co zmienia się na danych rzeczywistych.** W praktyce inżynierskiej funkcja kosztu nie jest zadana gotowym wzorem, lecz powstaje na podstawie pomiarów. Takie dane zawierają szum, bywają zbyt krótkie albo przeciwnie — bardzo liczne — a mierzone cechy często są ze sobą silnie skorelowane. Samo znalezienie minimum jest więc dopiero początkiem pracy. W tym laboratorium omówimy pięć zagadnień decydujących o tym, czy dopasowany model nadaje się do użytku: szacowanie niepewności parametrów, regularyzację grzbietową, uczenie na mini-paczkach, problem wielu minimów lokalnych oraz ocenę klasyfikatora.

**Na jakich danych pracujemy.** W pierwszych trzech częściach przeanalizujemy zapisy z testów wysiłkowych sportowców na cykloergometrze, podczas których obciążenie rośnie aż do wyczerpania, a potem następuje faza odpoczynku. Najpierw wyznaczymy, jak szybko tętno wraca do normy, a następnie zbudujemy model szacujący pobór tlenu na podstawie tętna i mocy. W częściach 4 i 5 przejdziemy do danych z akcelerometru smartwatcha noszonego na nadgarstku — wyznaczymy kadencję biegu i nauczymy się oceniać klasyfikator odróżniający bieg od marszu.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane w tym laboratorium</h3>
      <dl class="pr-kvs"><div><dt>Części 1–3</dt><dd>Zapisy z testów wysiłkowych 18 młodych sportowców na cykloergometrze, obejmujące tętno, moc i pobór tlenu (łącznie ${SG.n} oddechów).</dd></div><div><dt>Części 4–5</dt><dd>Sygnał przyspieszenia zarejestrowany smartwatchem noszonym na nadgarstku podczas marszu i biegu.</dd></div></dl>
      <p class="note">Wszystkie przytoczone poniżej wartości pochodzą bezpośrednio z tych zbiorów i są obliczane w przeglądarce tymi samymi funkcjami co w kolejnych częściach. Źródła i licencje obu zbiorów podajemy w odpowiadających im rozdziałach.</p>
      <p class="pr-maplink"><a href="#mapa">Mapa powiązań wszystkich tematów →</a></p></div>`;

  // ---------- the story
  const STORY = [
    { id: 'niepewnosc',
      sit: R`Po zakończeniu wysiłku tętno stopniowo wraca do wartości spoczynkowych. Do takiego zapisu dopasowujemy krzywą wykładniczą z dwoma parametrami: stałą czasową $\tau$ oraz poziomem końcowym $y_{\infty}$. Sam optymalizator zwraca nam jednak tylko dwie liczby i nie mówi, na ile można im ufać.`,
      known: R`Z metody Gaussa–Newtona (${T('gauss-newton', 'temat 6')}) znamy już macierz $J^{\mathsf{T}}J$, która opisuje lokalną krzywiznę funkcji kosztu i wyznacza kierunek kroku.`,
      fresh: R`Odwrotność tej samej macierzy, pomnożona przez oszacowaną wariancję szumu, daje nam macierz kowariancji parametrów $\Sigma$. Jeśli funkcja kosztu jest w otoczeniu minimum silnie zakrzywiona, niepewność wyniku jest mała; jeśli natomiast w pewnym kierunku zmienia się bardzo wolno (ma niewielką krzywiznę), niepewność gwałtownie rośnie. Gotowa funkcja <code>curve_fit</code> zwraca tę macierz (<code>pcov</code>) od razu obok wyznaczonych parametrów $\hat{\theta}$ (<code>popt</code>).`,
      data: R`Dla zawodnika nr 16 cały zapis daje $\tau=${tn(f16.p[0], 3)}\pm${tn(f16.se[0], 2)}$ s, ale jeśli ograniczymy się tylko do pierwszej minuty, wynik wynosi już $${tn(f60.p[0], 3)}\pm${tn(f60.se[0], 2)}$ s, ponieważ w tak krótkim fragmencie tętno nie zdąży się jeszcze wypłaszczyć.`,
      next: R`W tym przykładzie duża niepewność parametrów wynika po prostu ze zbyt krótkiego pomiaru, więc wystarczy zarejestrować dłuższy zapis. W części 2 zobaczymy jednak sytuację, w której nawet długi pomiar nie rozwiązuje problemu, ponieważ mierzone cechy (tętno i moc) są ze sobą silnie skorelowane.` },
    { id: 'regularyzacja',
      sit: R`Chcemy szacować pobór tlenu, czyli wzorcową miarę wysiłku, na podstawie łatwo dostępnych pomiarów tętna i mocy. W teście o narastającym obciążeniu obie te wielkości rosną jednak równocześnie (u zawodnika nr 13 ich korelacja wynosi aż $${tn(r13, 3)}$), więc dane nie pozwalają jednoznacznie rozdzielić ich wpływu.`,
      known: R`Z Laboratorium 7 znamy współczynnik uwarunkowania $\kappa$ i wydłużoną dolinę, która spowalniała spadek gradientu (${T('spadek', 'temat 2')}), a także tłumienie w metodzie Levenberga–Marquardta polegające na dodaniu $\lambda$ na przekątną macierzy (${T('gauss-newton', 'temat 6')}).`,
      fresh: R`Regularyzacja grzbietowa (kara $L_2$ za duże współczynniki) stosuje dokładnie to samo $\lambda$ na przekątnej układu równań normalnych, ale pozostawia je tam na stałe. Stabilizuje to rozwiązanie kosztem pewnego systematycznego przesunięcia. Siłę kary dobieramy na danych walidacyjnych pochodzących od innych osób, dzięki czemu po raz pierwszy o wyborze modelu nie decyduje wyłącznie błąd na zbiorze treningowym.`,
      data: R`Dla modelu o dwunastu cechach, uczonego na $60$ oddechach sześciu zawodników, regularyzacja obniża wartość RMSE u pozostałych osób z $${tn(va0, 2)}$ do $${tn(vaB, 2)}$ l/min.`,
      next: R`Dla regresji liniowej w części 2 współczynniki możemy wyznaczyć wprost z układu równań normalnych. Gdy jednak danych są tysiące lub miliony albo model jest nieliniowy, wracamy do iteracyjnego spadku gradientu — w części 3 sprawdzimy, jak przyspieszyć go za pomocą mini-paczek.` },
    { id: 'paczki',
      sit: R`Model szacowania poboru tlenu uczymy teraz iteracyjnie na całym zbiorze $${SG.n}$ oddechów. Ponieważ dokładne rozwiązanie możemy policzyć analitycznie, w każdej epoce widzimy, jak daleko nasz wynik znajduje się od minimum.`,
      known: R`Opieramy się na regule kroku spadku gradientu i granicy stabilności $2/L$ (${T('spadek', 'temat 2')}) oraz na szacowaniu gradientu z małych paczek danych, które poznaliśmy na ${T('ml', 'stronie o uczeniu maszynowym')}.`,
      fresh: R`Ponieważ funkcja straty jest średnią po próbkach, jej gradient również jest średnią. Gradient wyznaczony na paczce $\mathcal{B}$ wymaga znacznie mniej obliczeń, a średnio wskazuje właściwy kierunek, dzięki czemu w jednej epoce wykonujemy $\lceil n/|\mathcal{B}|\rceil$ kroków zamiast jednego. Ceną za to przyspieszenie jest zaszumienie gradientu, a warunkiem poprawnego działania — tasowanie danych przed każdą epoką.`,
      data: R`Przy paczkach po $32$ oddechy nadwyżka straty ponad minimum spada już po jednej epoce do $${tn(e32, 2)}$, natomiast pełny spadek gradientu nawet po dwudziestu epokach ma nadwyżkę $${tn(eN, 2)}$, co wynika ze złego uwarunkowania poznanego w części 2.`,
      next: R`W częściach 1–3 funkcja kosztu ma tylko jedno minimum, więc każda zbieżna metoda prowadzi do tego samego rozwiązania. W części 4 przejdziemy do funkcji niewypukłej o wielu minimach lokalnych i zobaczymy, jak szukać jej minimum globalnego.` },
    { id: 'minima',
      sit: R`Przechodzimy do danych ze smartwatcha, który ma wyznaczyć kadencję biegu, czyli częstotliwość sinusoidy najlepiej dopasowanej do sygnału przyspieszenia. Ponieważ szukana częstotliwość znajduje się wewnątrz funkcji trygonometrycznych, funkcja kosztu jest niewypukła i już w pięciosekundowym oknie ma aż $${FP.mins.length}$ lokalnych minimów.`,
      known: R`W ${T('newton', 'temacie 5')} widzieliśmy już funkcję z dwoma minimami lokalnymi, na której wynik metody Newtona zależał od punktu startowego. Wszystkie metody lokalne z Laboratorium 7 korzystają bowiem wyłącznie z informacji z najbliższego otoczenia bieżącego punktu.`,
      fresh: R`Optymalizator lokalny zbiega do najbliższego minimum. Dlatego sięgamy po strategię wielu startów (multi-start): uruchamiamy go z $m$ losowych punktów i wybieramy najlepsze rozwiązanie, a ograniczenia pudełkowe (bounds) zawężają poszukiwania do zakresu fizycznie uzasadnionego.`,
      data: R`W tym zapisie pojedynczy losowy start trafia do obszaru przyciągania minimum globalnego z prawdopodobieństwem $${tn(FP.best.share, 2)}$. Pozostałe uruchomienia kończą się w płytszych minimach lokalnych (albo na granicy przedziału) i z punktu widzenia lokalnego kryterium zbieżności nie dają żadnego sygnału błędu.`,
      next: R`Po części 4 wiemy już, jak dopasować model i upewnić się, że znalezione parametry odpowiadają minimum globalnemu. W ostatniej, 5. części przejdziemy do zadania klasyfikacji na tym samym sygnale ze smartwatcha i sprawdzimy, jak rzetelnie oceniać decyzje podejmowane przez gotowy model.` },
    { id: 'klasyfikator',
      sit: R`Na tym samym sygnale ze smartwatcha uczymy klasyfikator odróżniający bieg od marszu. Regresja logistyczna zwraca jednak oszacowane prawdopodobieństwo, podczas gdy użytkownik potrzebuje jednoznacznej decyzji binarnej.`,
      known: R`Wracamy do klasyfikatora uczonego spadkiem gradientu ze ${T('ml', 'strony o uczeniu maszynowym')} oraz do kary $L_2$, którą poznaliśmy w ${Pt('regularyzacja', 'części 2')}.`,
      fresh: R`Podczas uczenia optymalizator minimalizuje funkcję straty, ale w gotowym urządzeniu liczy się kompromis między dwoma rodzajami błędów: przeoczeniami i fałszywymi alarmami. Ich proporcję ustawiamy progiem decyzji już po zakończeniu uczenia, natomiast krzywa ROC i pole AUC pozwalają nam ocenić model jednocześnie w całym zakresie progów.`,
      data: R`Model o czterech cechach, sprawdzony na osobach spoza zbioru treningowego, osiąga $\text{AUC}=${tn(auc, 3)}$ bez kary i $${tn(aucL, 3)}$ przy $\lambda=0.01$. Bez regularyzacji, dla progu $0.5$, popełnia ${plN(cm.fn, 'przeoczenie', 'przeoczenia', 'przeoczeń')} i ${plN(cm.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}.`,
      next: R`W ten sposób całe laboratorium zatacza pełne koło: zaczynamy od pytania, na ile możemy ufać dwóm dopasowanym parametrom, a kończymy oceną całego modelu na danych osób, których nie użyto podczas uczenia.` },
  ];
  const story = el('ol', 'story');
  story.innerHTML = STORY.map((s, i) => { const p = prPart(s.id); return `<li class="st"><span class="st-n" aria-hidden="true">${p.n}</span><div class="st-b">
      <h3><a href="#${PRACTICE.id}-${p.id}">${p.title}</a><span class="tag">Część ${p.n} | ${p.tab}</span></h3>
      <p class="st-s">${mdi(s.sit)}</p>
      <dl class="st-g"><div><dt>Znasz z Laboratorium 7</dt><dd>${mdi(s.known)}</dd></div><div><dt>Nowe</dt><dd>${mdi(s.fresh)}</dd></div><div><dt>Na danych</dt><dd>${mdi(s.data)}</dd></div></dl>
      <p class="st-next">${mdi(s.next)}</p></div></li>`; }).join('');

  // ---------- experiment: one valley, three consequences
  const VIEW = [-0.6, 1.8, -0.9, 1.5], S = { c: 0.9, lam: 0 }, gz = M.rng(7), Z = Array.from({ length: 160 }, () => [gz.n(), gz.n()]);
  const lead = el('div', 'prose pr-wide', md(R`Trzy z pięciu omówionych wyżej zagadnień mają dokładnie tę samą przyczynę: geometrię doliny funkcji kosztu. Zobaczmy to w prostym eksperymencie liniowym z dwoma współczynnikami, $x_1$ i $x_2$, w którym wszystkie wielkości potrafimy wyznaczyć dokładnie. Suwakiem ustawisz korelację między dwiema ustandaryzowanymi cechami. Funkcja kosztu z karą ma postać $J(x)=\lVert Ax-b\rVert_2^2+\lambda\lVert x\rVert_2^2$, więc jej hesjan wynosi $2(A^{\mathsf{T}}A+\lambda I)$, a krzywizny wzdłuż głównych osi doliny są proporcjonalne do wartości własnych macierzy $A^{\mathsf{T}}A+\lambda I$. Oba wykresy przedstawiają dokładnie tę samą dolinę: lewy ilustruje przebieg optymalizacji, a prawy pokazuje, jak szum pomiarowy rozrzuca wyznaczone współczynniki.`));
  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const cS = Slider({ label: 'Korelacja dwóch cech', aria: 'korelacja dwóch cech', min: 0, max: 0.99, step: 0.01, value: S.c });
  const lC = Chips({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', value: 0, options: [0, 1, 10, 100].map(v => ({ v, label: String(v) })) });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Kształt doliny</h3>'; c1.append(cS.el, lC.el);
  c1.append(el('small', 'fix3', 'Korelacja 0 oznacza cechy niezależne, a bliska 1 cechy niemal współliniowe. Dla λ = 0 otrzymujemy zwykłą metodę najmniejszych kwadratów.'));
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Założenia</h3><p class="note pr-feats">' + mdi(R`Przyjmujemy $100$ pomiarów, rzeczywiste (zadane) współczynniki $(0.7,\ 0.3)$ oraz szum pomiarowy o odchyleniu standardowym $0.5$. Metoda spadku gradientu startuje z punktu $(-0.3,\ 0.1)$ ze współczynnikiem uczenia $\alpha=1/L$ (równym odwrotności największej krzywizny funkcji kosztu) i kończy działanie, gdy odległość od minimum spadnie poniżej $0.01$.`) + '</p>';
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pG = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Trajektoria metody spadku gradientu na mapie funkcji kosztu' });
  const pU = new Plot({ xlabel: 'x_1', ylabel: 'x_2', equal: true, aria: 'Rozrzut dopasowanych współczynników przy powtarzaniu pomiaru' });
  const gCard = plotCard('Optymalizacja <small>trajektoria metody spadku gradientu</small>', pG, legend([['dot', C.black, 'punkt startowy'], ['line', C.green, 'kolejne kroki'], ['star', C.black, 'minimum funkcji kosztu'], ['ring', C.red, 'współczynniki rzeczywiste']]));
  const uCard = plotCard('Niepewność <small>minima dla 160 powtórzeń pomiaru</small>', pU, legend([['dot', C.ink3, 'minimum jednego powtórzenia'], ['line', C.red, 'elipsy 1σ i 2σ'], ['star', C.black, 'minimum bez szumu'], ['ring', C.red, 'współczynniki rzeczywiste']]));
  const plots = el('div', 'plots'); plots.append(gCard, uCard);
  const stats = Stats([['k', R`Uwarunkowanie $\kappa$`, 'kappa'], ['gd', 'Kroki spadku gradientu', null], ['nw', 'Kroki metody Newtona', null], ['sa', 'Odchylenie std. wzdłuż doliny', null], ['sb', 'Odchylenie std. w poprzek doliny', null], ['bi', 'Przesunięcie minimum', null]]);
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
    status.textContent = V.kappa < 1.005 ? 'Dolina jest kołowa: krzywizna jest jednakowa we wszystkich kierunkach.'
      : `W poprzek doliny funkcja kosztu rośnie ${num(V.kappa, 3)} razy szybciej niż wzdłuż niej. Wzdłuż osi doliny suma współczynników pozostaje stała, zmienia się natomiast ich różnica.`;
    live = V;
  }
  let live = null;
  cS.oninput = v => { S.c = v; draw(); }; lC.onchange = v => { S.lam = v; draw(); };
  const set = (c, lam) => { cS.set(c, false); lC.set(lam, false); S.c = c; S.lam = lam; draw(); };
  root._live = () => ({ kappa: `$\\kappa=${tn(live.kappa, 3)}$`, ridgelam: `$\\lambda=${S.lam}$`, eigval: `$\\mu_{\\min}=${tn(live.mu[0], 3)}$, $\\mu_{\\max}=${tn(live.mu[1], 3)}$`, xvec: `minimum funkcji kosztu: $(x_1,\\ x_2)=${tv(live.wmin, 3)}$`, nsamp: '$n=100$ pomiarów' });

  const A = PM.valley(0, 0), B0 = PM.valley(0.98, 0), B1 = PM.valley(0.98, 1), B10 = PM.valley(0.98, 10), B100 = PM.valley(0.98, 100);
  const missions = Missions('praktyka-wprowadzenie', [
    { t: 'Kołowa dolina', q: R`Ustaw korelację $0$ oraz $\lambda=0$. **Zastanów się:** ile kroków wykona metoda spadku gradientu? Jaki kształt przyjmie chmura oszacowań przy powtarzaniu pomiarów?`,
      acts: [['Cechy niezależne', () => set(0, 0)]],
      a: R`Dla cech niezależnych krzywizna doliny jest jednakowa w każdym kierunku, a współczynnik uwarunkowania wynosi $1$. Gradient wskazuje wówczas dokładnie w stronę minimum, więc przy współczynniku uczenia równym odwrotności krzywizny ($1/L$) algorytm trafia w nie od razu — wystarcza $${A.steps}$ krok. Chmura oszacowań ma kształt koła o promieniu około $${tn(A.sd[0], 2)}$: oba współczynniki są wyznaczone równie dokładnie i niezależnie od siebie. Jest to przypadek idealny, od którego dane z rzeczywistych pomiarów zwykle wyraźnie odbiegają.` },
    { t: 'Jedna przyczyna, trzy skutki', q: R`Zwiększ korelację do $0.98$. **Zastanów się:** jak zmieniła się trajektoria spadku gradientu? Dlaczego chmura oszacowań rozciągnęła się akurat wzdłuż doliny? Co łączy oba wykresy?`,
      acts: [['Cechy niemal współliniowe', () => set(0.98, 0)]],
      a: R`Wartości własne macierzy $A^{\mathsf{T}}A$ wynoszą teraz $\mu_{\max}=${tn(B0.mu[1], 3)}$ w poprzek doliny i zaledwie $\mu_{\min}=${tn(B0.mu[0], 3)}$ wzdłuż niej (co odpowiada krzywiznom $2\mu_{\max}$ oraz $2\mu_{\min}$), co daje $\kappa=${tn(B0.kappa, 3)}$. Taki kształt doliny ma trzy bezpośrednie konsekwencje.

**Spadek gradientu.** Maksymalny stabilny współczynnik uczenia narzuca stromy kierunek poprzeczny. Przy $\alpha=1/L$ pierwszy krok sprowadza punkt na oś doliny, lecz każdy kolejny redukuje pozostałą odległość od minimum tylko o ułamek $1/\kappa$: zamiast jednego kroku potrzeba ich $${B0.steps}$ (zgodnie z analizą z tematu 2).

**Metody Newtona i Gaussa–Newtona.** Mnożą gradient przez odwrotność macierzy krzywizny (hesjanu), więc w tym kwadratowym zadaniu nadal osiągają minimum w jednym kroku. Wymagają jednak rozwiązania układu równań, który przy dużym $\kappa$ staje się wrażliwy na błędy zaokrągleń (tematy 5 i 6).

**Niepewność oszacowań.** W kierunku o najmniejszej krzywiźnie funkcja kosztu niemal się nie zmienia, przez co szum pomiarowy łatwo przesuwa położenie minimum wzdłuż doliny. Rozrzut wzdłuż doliny sięga $${tn(B0.sd[0], 2)}$, podczas gdy w poprzek wynosi zaledwie $${tn(B0.sd[1], 2)}$: suma współczynników jest wyznaczona dokładnie, natomiast ich różnica — bardzo niepewnie.

Ta sama macierz, która wyznacza krok metod drugiego rzędu, po odwróceniu określa zatem niepewność parametrów. Korzysta z tego część 1, a część 2 pokazuje, skąd biorą się tak źle uwarunkowane, wydłużone doliny funkcji kosztu w rzeczywistych danych.` },
    { t: 'λ na przekątnej', q: R`Pozostaw korelację $0.98$ i zwiększaj parametr $\lambda$. **Zastanów się:** co poprawia się wraz ze wzrostem kary, a co ulega pogorszeniu? W którą stronę przesuwa się gwiazdka?`,
      acts: [[R`$\lambda=1$`, () => set(0.98, 1)], [R`$\lambda=10$`, () => set(0.98, 10)], [R`$\lambda=100$`, () => set(0.98, 100)]],
      a: R`Dodanie $\lambda I$ na przekątną macierzy $A^{\mathsf{T}}A$ zwiększa obie wartości własne $\mu_i$ dokładnie o $\lambda$ (a krzywizny hesjanu o $2\lambda$). W kierunku dużej krzywizny (stromym) ma to niewielkie znaczenie, natomiast w kierunku małej krzywizny diametralnie zmienia proporcje. Dla $\lambda=10$ współczynnik uwarunkowania spada z $${tn(B0.kappa, 3)}$ do $${tn(B10.kappa, 3)}$, spadek gradientu wymaga $${B10.steps}$ kroków zamiast $${B0.steps}$, a rozrzut współczynników wzdłuż doliny maleje z $${tn(B0.sd[0], 2)}$ do $${tn(B10.sd[0], 2)}$.

Ceną stabilizacji jest obciążenie (przesunięcie) estymatora: minimum przesuwa się od wartości rzeczywistych o $${tn(B10.bias, 2)}$ w stronę równych współczynników oraz w kierunku zera. Dla $\lambda=1$ przesunięcie wynosi $${tn(B1.bias, 2)}$, natomiast dla $\lambda=100$ osiąga już $${tn(B100.bias, 2)}$ — więcej niż pierwotny rozrzut, który kara miała ograniczyć ($${tn(B0.sd[0], 2)}$). Właściwa wartość $\lambda$ leży pomiędzy tymi skrajnościami i nie można jej wyznaczyć na podstawie samego błędu treningowego: należy ją dobrać na zbiorze walidacyjnym.

W metodzie Levenberga–Marquardta (temat 6) parametr $\lambda$ działa jedynie w trakcie iteracji i maleje wraz ze spadkiem kosztu, więc nie zmienia położenia rozwiązania. W regularyzacji grzbietowej pozostaje na stałe i modyfikuje samo zadanie optymalizacji — tym zajmuje się część 2.` },
  ]);

  // ---------- ideas that return
  const ideas = el('div', 'tblw');
  ideas.innerHTML = `<table class="tbl pr-tools pr-ideas"><thead><tr><th>Idea</th><th>W Laboratorium 7</th><th>W Laboratorium 8</th></tr></thead><tbody>${[
    [R`**Krzywizna funkcji kosztu** (macierze $J^{\mathsf{T}}J$ i $A^{\mathsf{T}}A$)`,
      R`W metodach Newtona i Gaussa–Newtona (${T('newton', 'tematy 5')} i ${T('gauss-newton', '6')}) macierz krzywizny wyznacza kierunek i długość kroku, a stosunek największej i najmniejszej krzywizny ($\kappa$) decyduje o liczbie kroków spadku gradientu (${T('spadek', 'temat 2')}).`,
      R`Po odwróceniu ta sama macierz daje niepewność parametrów (${Pt('niepewnosc', 'część 1')}). Współliniowe cechy powodują krzywiznę bliską zeru (${Pt('regularyzacja', 'część 2')}), a duże $\kappa$ spowalnia spadek z pełnym gradientem (${Pt('paczki', 'część 3')}).`],
    [R`**Dodanie $\lambda$ na przekątną macierzy**`,
      R`W metodzie Levenberga–Marquardta (${T('gauss-newton', 'temat 6')}) dodanie $\lambda$ pełni rolę tłumienia: stabilizuje krok i maleje, gdy kolejne iteracje obniżają koszt.`,
      R`W regularyzacji $L_2$ (${Pt('regularyzacja', 'części 2')} i ${Pt('klasyfikator', '5')}) parametr $\lambda$ zostaje w układzie na stałe, stabilizując rozwiązanie kosztem jego przesunięcia.`],
    [R`**Lokalny charakter metod gradientowych**`,
      R`Ponieważ metody gradientowe korzystają wyłącznie z otoczenia bieżącego punktu, musimy dobierać długość kroku (${T('spadek', 'tematy 2')} i ${T('armijo', '4')}), a przy funkcji z dwoma minimami wynik metody Newtona zależy od punktu startowego (${T('newton', 'temat 5')}).`,
      R`Z tego samego powodu dopasowanie krzywej nieliniowej wymaga podania punktu startowego (${Pt('niepewnosc', 'część 1')}), a przy wielu minimach lokalnych stosujemy strategię wielu startów (${Pt('minima', 'część 4')}).`],
    [R`**Gradient jako średnia po próbkach**`,
      R`Z szacowaniem gradientu na paczkach danych spotkaliśmy się już przy uczeniu klasyfikatora z zegarka na ${T('ml', 'stronie o uczeniu maszynowym')}.`,
      R`Tutaj rozwijamy to podejście o paczki, epoki i tasowanie danych (${Pt('paczki', 'część 3')}), a w ${Pt('minima', 'części 4')} widzimy, jak szum gradientu pomaga opuszczać płytkie minima lokalne.`],
    [R`**Niski błąd treningowy nie wystarcza do oceny modelu**`,
      R`Zwykle samo minimum funkcji kosztu traktowaliśmy jako wynik końcowy, z jednym wyjątkiem: klasyfikator na ${T('ml', 'stronie o uczeniu maszynowym')} testowaliśmy już na nowych osobach.`,
      R`Teraz tę zasadę stosujemy konsekwentnie: oceniamy niepewność parametrów (${Pt('niepewnosc', 'część 1')}), dobieramy $\lambda$ na zbiorze walidacyjnym (${Pt('regularyzacja', 'część 2')}) i oceniamy gotowy klasyfikator za pomocą progu decyzji oraz krzywej ROC (${Pt('klasyfikator', 'część 5')}).`],
  ].map(r => `<tr>${r.map(c => `<td>${mdi(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const next = el('div', '', box('nb', 'Co warto zapamiętać', R`W Laboratorium 8 nie wprowadzamy nowych algorytmów minimalizacji — skupiamy się na tym, co zrobić z wynikiem optymalizacji w praktyce. Uczymy się oceniać niepewność parametrów, stabilizować model przy współliniowych cechach, przyspieszać uczenie na dużych zbiorach danych, szukać minimum globalnego przy wielu minimach lokalnych oraz rzetelnie oceniać decyzje klasyfikatora. Na górze każdej części znajdziesz ramkę „Na czym to się opiera”, która podpowiada, do których tematów z Laboratorium 7 warto wrócić.`));
  root.append(top, el('h3', 'h-sec', 'Pięć zagadnień tego laboratorium'), story, el('h3', 'h-sec', 'Eksperyment: kształt doliny funkcji kosztu i jego trzy konsekwencje'), lead, lab,
    el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, el('h3', 'h-sec', 'Pięć wspólnych idei'), ideas, next);
  draw();
  return { el: root };
}
