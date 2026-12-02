/* =====================================================================
   Page "Optymalizacja w praktyce" (#praktyka, #praktyka-<part>): what comes after writing one's own optimisers.
   Five parts, each with a story, an experiment and missions, and a closing set of questions:
     1 niepewnosc     ready-made solvers and the uncertainty of fitted parameters
     2 regularyzacja  ridge regression: collinear features, conditioning, the U-shaped validation error
     3 porcje         mini-batch SGD by epochs: batch, epoch, shuffling            (practice2.js)
     4 minima         local and global minima, multi-start, box bounds              (practice2.js)
     5 klasyfikator   decision threshold, confusion matrix, ROC and AUC             (practice2.js)
   This file also holds the glossary entries and the symbol tagging the page adds. Numerics: practice_math.js.
   ===================================================================== */

/* ---------- symbols of this page ---------- */
G_ATOM.unshift([/\\sigma_\{(?:\\tau|y)\}/y, 'perr'], [/X\^\{\\top\}X/y, 'XtX'], [/\\mathbf\{w\}/y, 'wvec'], [/\\mathbf\{y\}/y, 'yvec'], [/p_\{\\text\{próg\}\}/y, 'thr']);
Object.assign(G_CW, { '\\Sigma': 'pcov', '\\mu': 'eigval' });
Object.assign(G_LET, { X: 'xmat', B: 'bsize' });
['perr', 'XtX', 'thr'].forEach(k => G_OWN.add(k));
Object.assign(GLOSS_CTX, {
  'pr-fit': { time: 'tsec', ndim: 'nmeas', rho: 'corr' },
  'pr-ridge': { lambda: 'ridgelam', ndim: 'nsamp', wgt: 'wcoef', bias: 'icept' },
  'pr-sgd': { ndim: 'nsamp', wgt: 'wcoef', bias: 'icept' },
  'pr-multi': { xscal: 'freqx', accel: 'amp', bias: 'amp', time: 'twin', mcurv: 'nstart', prob: 'phit', ndim: 'nmeas' },
  'pr-clf': { sigma: 'sigmoid', zfeat: 'zlin', ymeas: 'ylabel', ndim: 'nsamp', lambda: 'ridgelam', wgt: 'wcoef', bias: 'icept' },
  'pr-quiz': { lambda: 'ridgelam', mcurv: 'nstart', prob: 'phit', ndim: 'nsamp', zfeat: 'zlin' },
});
Object.assign(GLOSS, {
  pcov: { s: R`\Sigma`, t: 'Macierz kowariancji parametrów (covariance matrix)',
    what: R`Kwadratowa tablica liczb, która opisuje niepewność dopasowanych parametrów. Na przekątnej stoją wariancje, czyli kwadraty niepewności poszczególnych parametrów, a poza przekątną kowariancje: informacja o tym, czy błędy dwóch parametrów są ze sobą powiązane.`,
    how: [R`Dopasuj model i oblicz jakobian reszt $J$ w punkcie rozwiązania.`, R`Oszacuj wariancję szumu: sumę kwadratów reszt podziel przez liczbę pomiarów pomniejszoną o liczbę parametrów.`, R`Pomnóż tę wariancję przez macierz odwrotną do $J^{\top}J$.`, R`W Pythonie macierz tę zwraca funkcja <code>curve_fit</code> jako drugi wynik (<code>pcov</code>).`],
    why: R`Bez niej dopasowany parametr jest liczbą bez informacji o wiarygodności. Pierwiastki z przekątnej to niepewności, które podaje się w raporcie razem z wynikiem. Macierz jest wiarygodna tylko wtedy, gdy model jest poprawny, a błędy pomiarów są niezależne i mają jednakowy rozrzut.` },
  perr: { s: R`\sigma_{\tau}`, t: 'Niepewność parametru, błąd standardowy (standard error)',
    what: R`Typowa wielkość, o jaką oszacowany parametr różniłby się od wartości prawdziwej, gdyby pomiar powtarzać w tych samych warunkach. Indeks dolny wskazuje parametr, którego niepewność dotyczy.`,
    how: [R`Weź odpowiedni element przekątnej macierzy kowariancji $\Sigma$.`, R`Wyciągnij z niego pierwiastek kwadratowy. W Pythonie: <code>np.sqrt(np.diag(pcov))</code>.`],
    why: R`Pozwala ocenić, czy różnica między dwoma wynikami jest rzeczywista. Wynik zapisuje się jako wartość plus minus niepewność. W około dwóch trzecich powtórzeń taki przedział obejmuje wartość prawdziwą, a przedział dwukrotnie szerszy obejmuje ją w około $95\%$ powtórzeń.` },
  corr: { s: R`\rho`, t: 'Współczynnik korelacji oszacowań',
    what: R`Liczba od $-1$ do $1$, która mówi, czy błędy dwóch parametrów idą w parze. Wartość bliska $-1$ oznacza, że zawyżeniu jednego parametru towarzyszy zaniżenie drugiego.`,
    how: [R`Weź element macierzy kowariancji leżący poza przekątną.`, R`Podziel go przez iloczyn niepewności obu parametrów.`],
    why: R`Silna korelacja oznacza, że dane słabo rozróżniają wpływ obu parametrów: jeden może zastąpić drugi. Na mapie kosztu odpowiada jej wydłużona, ukośna dolina, a w układzie równań duży wskaźnik uwarunkowania.` },
  xmat: { s: R`X`, t: 'Macierz cech',
    what: R`Tablica danych wejściowych modelu: każdy wiersz to jedna próbka (jeden pomiar), a każda kolumna to jedna cecha. W algebrze liniowej tę samą macierz oznacza się często literą $A$.`,
    how: [R`Ułóż wartości cech wszystkich próbek w wiersze.`, R`Każdą kolumnę standaryzuj: odejmij jej średnią i podziel przez odchylenie standardowe, obliczone na danych uczących.`],
    why: R`Iloczyn $X\mathbf{w}$ daje przewidywania modelu liniowego dla wszystkich próbek naraz. Od tego, jak bardzo kolumny są do siebie podobne, zależy uwarunkowanie zadania.` },
  XtX: { s: R`X^{\top}X`, t: 'Macierz układu równań normalnych',
    what: R`Kwadratowa, symetryczna macierz o wymiarze równym liczbie cech. Dla cech po standaryzacji jej elementy to korelacje między cechami pomnożone przez liczbę próbek.`,
    how: [R`Pomnóż transpozycję macierzy cech przez samą macierz cech.`, R`W regularyzacji grzbietowej do każdego elementu przekątnej dodaj $\lambda$.`],
    why: R`Jej wartości własne to krzywizny funkcji kosztu w kolejnych kierunkach. Gdy dwie cechy są prawie jednakowe, jedna z wartości własnych jest bliska zeru: macierz jest źle uwarunkowana, a rozwiązanie niestabilne.` },
  wvec: { s: R`\mathbf{w}`, t: 'Wektor wag modelu',
    what: R`Wszystkie wagi modelu zebrane w jeden wektor: po jednej wadze dla każdej cechy.`,
    how: [R`Wyznacza się go przez minimalizację funkcji kosztu: wprost z układu równań normalnych albo krok po kroku metodą spadku gradientu.`],
    why: R`Jest tym, czego szukamy. Zastępuje punkt $\mathbf{x}$ z wcześniejszych tematów: jeden wektor wag to jeden punkt mapy kosztu, czyli jeden konkretny model.` },
  yvec: { s: R`\mathbf{y}`, t: 'Wektor wartości zmierzonych',
    what: R`Wartości, które model ma przewidywać, zebrane w jeden wektor: po jednej dla każdej próbki.`,
    how: [R`Są to dane: wyniki pomiarów odniesienia.`],
    why: R`Różnica $X\mathbf{w}-\mathbf{y}$ to wektor reszt. Jego norma mierzy błąd dopasowania.` },
  wcoef: { s: R`w_j`, t: 'Waga cechy (współczynnik regresji)',
    what: R`Liczba, przez którą model mnoży jedną cechę. Dla cech po standaryzacji mówi, o ile zmienia się przewidywanie, gdy cecha wzrośnie o jedno odchylenie standardowe.`,
    how: [R`Jest wynikiem dopasowania, czyli minimalizacji funkcji kosztu.`, R`Regularyzacja zmniejsza wagi tym mocniej, im większy jest współczynnik $\lambda$.`],
    why: R`Wagi pozwalają odczytać, które cechy model uznał za istotne. Gdy cechy są współliniowe, wagi stają się duże, mają przeciwne znaki i przestają cokolwiek znaczyć, choć przewidywania pozostają poprawne.` },
  icept: { s: R`b`, t: 'Wyraz wolny (intercept)',
    what: R`Stały składnik modelu: przewidywanie dla próbki, której wszystkie cechy po standaryzacji są równe zeru, czyli dla próbki przeciętnej.`,
    how: [R`Gdy cechy są standaryzowane, wyraz wolny jest równy średniej wartości zmierzonej w danych uczących.`, R`W macierzy cech odpowiada mu kolumna jedynek.`],
    why: R`Wyrazu wolnego nie obejmuje się karą regularyzacji. Kara ma zmniejszać wpływ cech, a nie przesuwać wszystkie przewidywania w stronę zera.` },
  ridgelam: { s: R`\lambda`, t: 'Współczynnik regularyzacji',
    what: R`Nieujemna liczba, która ustala siłę kary za duże wagi. Dla $\lambda=0$ kary nie ma i otrzymujemy zwykłą metodę najmniejszych kwadratów.`,
    how: [R`Nie wynika z minimalizacji kosztu na danych uczących: jest hiperparametrem (hyperparameter), który wybiera się z zewnątrz.`, R`Dopasuj model dla kilkunastu wartości $\lambda$ rozłożonych równomiernie w skali logarytmicznej.`, R`Wybierz tę, dla której błąd na danych walidacyjnych jest najmniejszy.`],
    why: R`Zbyt małe $\lambda$ pozwala modelowi dopasować się do szumu (nadmierne dopasowanie), a zbyt duże tłumi także prawdziwe zależności (niedopasowanie). W układzie równań $\lambda$ dodaje się do przekątnej macierzy, co zmniejsza jej wskaźnik uwarunkowania.` },
  eigval: { s: R`\mu`, t: 'Wartość własna macierzy',
    what: R`Dla symetrycznej macierzy $X^{\top}X$ wartości własne to krzywizny funkcji kosztu wzdłuż głównych osi doliny. Największą oznaczamy $\mu_{\max}$, a najmniejszą $\mu_{\min}$.`,
    how: [R`W Pythonie: <code>np.linalg.eigvalsh</code>.`, R`Po dodaniu $\lambda$ do przekątnej każda wartość własna rośnie dokładnie o $\lambda$.`],
    why: R`Iloraz największej i najmniejszej wartości własnej to wskaźnik uwarunkowania. Wartość własna bliska zeru oznacza kierunek, w którym koszt prawie się nie zmienia, więc dane nie wyznaczają w nim rozwiązania.` },
  rmsev: { s: R`\text{RMSE}`, t: 'Błąd średniokwadratowy (root-mean-square error, RMSE)',
    what: R`Typowa wielkość błędu przewidywania, w tych samych jednostkach co wielkość przewidywana.`,
    how: [R`Dla każdej próbki oblicz różnicę między przewidywaniem a wartością zmierzoną.`, R`Różnice podnieś do kwadratu i oblicz ich średnią.`, R`Wyciągnij pierwiastek kwadratowy.`],
    why: R`Obliczony na danych uczących mówi tylko, jak dobrze model odtwarza to, co już widział. O jakości modelu świadczy błąd na danych, których nie użyto do dopasowania: walidacyjnych i testowych.` },
  bsize: { s: R`B`, t: 'Rozmiar porcji danych (batch size)',
    what: R`Liczba próbek, z których obliczany jest gradient w jednym kroku. Dla $B=1$ każdy krok korzysta z jednej próbki, a dla $B=n$ ze wszystkich, jak w zwykłej metodzie spadku gradientu.`,
    how: [R`Wybiera się go z góry, zwykle jako potęgę dwójki: 16, 32, 64.`, R`Jedna epoka składa się z $n/B$ kroków, zaokrąglonych w górę.`],
    why: R`Mała porcja to tani, ale niedokładny gradient: wiele szybkich kroków i koszt, który na końcu „drga” wokół minimum. Duża porcja to dokładny gradient i gładki przebieg, ale mało kroków przy tej samej liczbie obliczeń.` },
  epoch: { s: R`\text{epoka}`, t: 'Epoka (epoch)',
    what: R`Jedno pełne przejście przez wszystkie dane uczące: każda próbka zostaje użyta dokładnie raz.`,
    how: [R`Potasuj kolejność próbek.`, R`Podziel je na kolejne porcje po $B$ próbek.`, R`Dla każdej porcji wykonaj jeden krok spadku gradientu.`],
    why: R`Jest naturalną jednostką nakładu obliczeń: jedna epoka kosztuje tyle samo niezależnie od rozmiaru porcji, bo zawsze przetwarza wszystkie próbki. Dlatego przebiegi uczenia porównuje się na wykresach kosztu w funkcji numeru epoki.` },
  freqx: { s: R`x`, t: 'Częstotliwość dopasowywanej sinusoidy',
    what: R`Niewiadoma zadania: liczba powtórzeń rytmu sygnału na sekundę, w hercach. Pomnożona przez $60$ daje liczbę powtórzeń na minutę; dla biegu jest to liczba kroków na minutę, czyli kadencja.`,
    how: [R`Dla wybranej częstotliwości wyznacz najlepsze amplitudy i poziom sinusoidy.`, R`Oblicz koszt takiego dopasowania.`, R`Szukaj częstotliwości o najmniejszym koszcie.`],
    why: R`Występuje wewnątrz funkcji cosinus i sinus, dlatego koszt jako funkcja częstotliwości ma wiele dolin. To typowy przykład zadania, w którym metoda lokalna nie wystarcza.` },
  amp: { s: R`a,\ b,\ c`, t: 'Amplitudy i poziom sinusoidy',
    what: R`Trzy pozostałe parametry modelu: $c$ to średni poziom sygnału, a $a$ i $b$ to amplitudy składowej cosinusowej i sinusowej. Razem ustalają wysokość i przesunięcie sinusoidy.`,
    how: [R`Dla ustalonej częstotliwości model zależy od nich liniowo.`, R`Najlepsze wartości wynikają więc wprost z układu równań normalnych, bez iteracji.`],
    why: R`Dzięki temu z czterech niewiadomych zostaje jedna i koszt można narysować jako zwykły wykres funkcji jednej zmiennej.` },
  twin: { s: R`t`, t: 'Czas w oknie pomiarowym',
    what: R`Czas liczony od początku analizowanego fragmentu sygnału, w sekundach.`,
    how: [R`Czujnik zapisuje 20 próbek na sekundę, więc kolejne chwile różnią się o $0.05$ s.`],
    why: R`Im dłuższe okno, tym dokładniej da się wyznaczyć częstotliwość, ale tym węższe stają się doliny funkcji kosztu.` },
  nstart: { s: R`m`, t: 'Liczba startów',
    what: R`Liczba losowych punktów początkowych, z których uruchamiany jest optymalizator lokalny.`,
    how: [R`Wylosuj $m$ punktów równomiernie w dozwolonym przedziale.`, R`Z każdego uruchom optymalizację lokalną.`, R`Z otrzymanych wyników wybierz ten o najmniejszym koszcie.`],
    why: R`Każdy dodatkowy start zwiększa szansę trafienia w dolinę z minimum globalnym, ale kosztuje jedną pełną optymalizację. Pewności, że znaleziono minimum globalne, nie daje żadna skończona liczba startów.` },
  phit: { s: R`p`, t: 'Szansa trafienia jednym startem',
    what: R`Prawdopodobieństwo, że losowo wybrany punkt startowy leży w dolinie, która prowadzi do minimum globalnego. Tę dolinę nazywa się basenem przyciągania (basin of attraction) minimum.`,
    how: [R`Dla funkcji jednej zmiennej: podziel szerokość doliny minimum globalnego przez szerokość całego przedziału poszukiwań.`, R`Szansa, że trafi choć jeden z $m$ niezależnych startów, wynosi $1-(1-p)^m$.`],
    why: R`W prawdziwym zadaniu tej wartości nie znamy, bo nie wiemy, gdzie leży minimum globalne. Tutaj funkcję da się narysować, więc można sprawdzić, ile startów daje rozsądną pewność.` },
  zlin: { s: R`z`, t: 'Wynik liniowy modelu',
    what: R`Liczba obliczona z cech przed zastosowaniem funkcji logistycznej: wyraz wolny plus suma cech pomnożonych przez wagi. Może przyjąć dowolną wartość rzeczywistą.`,
    how: [R`Każdą cechę po standaryzacji pomnóż przez jej wagę.`, R`Zsumuj iloczyny i dodaj wyraz wolny.`],
    why: R`Znak wyniku liniowego rozstrzyga o klasie przy progu $0.5$, a jego wielkość o pewności modelu. Dla dużych wartości bezwzględnych naiwny wzór na funkcję logistyczną zawodzi numerycznie.` },
  thr: { s: R`p_{\text{próg}}`, t: 'Próg decyzji (decision threshold)',
    what: R`Wartość prawdopodobieństwa, od której model zgłasza klasę dodatnią, tutaj bieg.`,
    how: [R`Wybiera się go po zakończeniu uczenia: nie zmienia modelu, tylko sposób korzystania z jego wyników.`, R`Obniżenie progu zwiększa czułość i liczbę fałszywych alarmów, a podwyższenie zmniejsza jedno i drugie.`],
    why: R`Właściwa wartość zależy od tego, który błąd jest w danym zastosowaniu kosztowniejszy. Wartość $0.5$ jest tylko punktem wyjścia.` },
  confm: { s: R`\text{TP},\ \text{FP},\ \text{FN},\ \text{TN}`, t: 'Macierz pomyłek (confusion matrix)',
    what: R`Cztery liczby, które rozdzielają wszystkie próbki według tego, jaka była prawda i co zgłosił model: trafienia (true positives, TP), fałszywe alarmy (false positives, FP), przeoczenia (false negatives, FN) i poprawne odrzucenia (true negatives, TN).`,
    how: [R`Dla każdej próbki porównaj prawdopodobieństwo z progiem decyzji.`, R`Policz próbki w każdej z czterech kombinacji prawdy i decyzji.`],
    why: R`Pokazuje, jakie błędy popełnia model, a nie tylko ile. Z tych czterech liczb oblicza się wszystkie pozostałe miary: trafność, czułość, swoistość i precyzję.` },
  tpr: { s: R`\text{TPR}`, t: 'Czułość (sensitivity, true positive rate)',
    what: R`Odsetek próbek klasy dodatniej, które model poprawnie wykrył. Tutaj: jaka część okien biegu została rozpoznana jako bieg.`,
    how: [R`Podziel liczbę trafień przez liczbę wszystkich próbek klasy dodatniej: $\text{TP}/(\text{TP}+\text{FN})$.`],
    why: R`W badaniach przesiewowych to najważniejsza miara: niska czułość oznacza przeoczone przypadki choroby. Czułość równą $1$ łatwo uzyskać, zgłaszając zawsze klasę dodatnią, dlatego ocenia się ją razem z odsetkiem fałszywych alarmów.` },
  fpr: { s: R`\text{FPR}`, t: 'Odsetek fałszywych alarmów (false positive rate)',
    what: R`Odsetek próbek klasy ujemnej, które model błędnie zgłosił jako dodatnie. Tutaj: jaka część okien marszu została uznana za bieg. Dopełnienie do jedności nazywa się swoistością (specificity).`,
    how: [R`Podziel liczbę fałszywych alarmów przez liczbę wszystkich próbek klasy ujemnej: $\text{FP}/(\text{FP}+\text{TN})$.`],
    why: R`Jest osią poziomą krzywej ROC. Każdy fałszywy alarm ma swój koszt: niepotrzebne badanie, niepokój pacjenta albo zapis treningu, którego nie było.` },
  auc: { s: R`\text{AUC}`, t: 'Pole pod krzywą ROC (area under the curve)',
    what: R`Jedna liczba, która podsumowuje jakość klasyfikatora dla wszystkich progów decyzji naraz. Jest równa prawdopodobieństwu, że losowo wybrana próbka klasy dodatniej dostanie od modelu wyższy wynik niż losowo wybrana próbka klasy ujemnej.`,
    how: [R`Przesuwaj próg od $1$ do $0$ i dla każdej wartości zaznacz punkt o współrzędnych: odsetek fałszywych alarmów, czułość.`, R`Połącz punkty: to krzywa ROC (receiver operating characteristic).`, R`Oblicz pole pod nią. W Pythonie: <code>sklearn.metrics.roc_auc_score</code>.`],
    why: R`Wartość $1$ oznacza idealne rozdzielenie klas, a $0.5$ model nie lepszy od rzutu monetą. Nie zależy od wybranego progu ani od proporcji klas, dlatego służy do porównywania modeli i do wyboru hiperparametrów.` },
});

/* ---------- parts of the page (main.js builds the menu, the tabs and the routes from this list) ---------- */
const PRACTICE = { id: 'praktyka', title: 'Optymalizacja w praktyce', tag: 'Kolejny krok',
  lead: 'Własny optymalizator to dopiero początek. Pięć zagadnień, które decydują o tym, czy dopasowany model nadaje się do użytku.',
  parts: [
    { id: 'niepewnosc', tab: 'Niepewność', title: 'Na ile można ufać dopasowanym parametrom?', make: () => PrFit(),
      menu: 'Gotowe funkcje dopasowujące i to, czego własny optymalizator nie podaje: niepewność każdego parametru odczytana z macierzy kowariancji.' },
    { id: 'regularyzacja', tab: 'Regularyzacja', title: 'Co zrobić, gdy cechy mierzą prawie to samo?', make: () => PrRidge(),
      menu: 'Współliniowe cechy, długa dolina kosztu i wagi bez znaczenia. Kara za duże wagi poprawia uwarunkowanie, a jej siłę wybiera się na danych walidacyjnych.' },
    { id: 'porcje', tab: 'Porcje danych', title: 'Jak uczyć model, gdy danych jest dużo?', make: () => PrSgd(),
      menu: 'Stochastyczny spadek gradientu od środka: porcja, epoka i tasowanie. Dlaczego koszt „drga” i co się dzieje, gdy danych się nie potasuje.' },
    { id: 'minima', tab: 'Wiele minimów', title: 'Skąd wiadomo, że to najgłębsza dolina?', make: () => PrMulti(),
      menu: 'Kadencja biegu wyznaczana z prawdziwego sygnału zegarka: funkcja kosztu z kilkunastoma dolinami, optymalizator lokalny i strategia wielu startów.' },
    { id: 'klasyfikator', tab: 'Klasyfikator', title: 'Jak ocenić klasyfikator?', make: () => PrClf(),
      menu: 'Próg decyzji, fałszywe alarmy i przeoczenia, macierz pomyłek, krzywa ROC i pole AUC. Do tego funkcja logistyczna odporna na przepełnienie.' },
    { id: 'pytania', tab: 'Sprawdź się', title: 'Sprawdź się', make: () => { const q = QuizPage('praktyka'); q.el.dataset.ctx = 'pr-quiz'; return q; },
      menu: 'Jedenaście pytań z natychmiastową odpowiedzią, obejmujących wszystkie pięć części.' },
  ] };

QUIZ.praktyka = [
  { q: R`Funkcja dopasowująca zwróciła macierz kowariancji $\Sigma=\begin{bmatrix}4&-1\\-1&0.25\end{bmatrix}$. Oblicz niepewność (błąd standardowy) pierwszego parametru.`, num: 2, tol: 1e-3,
    why: R`Niepewność to pierwiastek z elementu przekątnej: $\sqrt{4}=2$. Niepewność drugiego parametru wynosi $\sqrt{0.25}=0.5$, a element poza przekątną mówi, że błędy obu parametrów są ujemnie skorelowane.` },
  { q: R`Stałą czasową wyznaczono dwukrotnie: $70\pm 18$ s przed cyklem treningów i $64\pm 18$ s po nim. Jaki wniosek jest uzasadniony?`, opts: ['Stała czasowa zmalała o 6 s, więc wydolność się poprawiła.', 'Różnica jest znacznie mniejsza od niepewności, więc z tych pomiarów nie wynika żadna zmiana.', 'Pomiary są błędne, bo niepewność jest taka sama.', 'Stała czasowa wzrosła.'], ok: 1,
    why: R`Różnica wynosi $6$ s, a niepewność różnicy około $\sqrt{18^2+18^2}\approx 25$ s. Taki wynik równie dobrze mógł powstać przypadkiem. Potrzebny jest dłuższy zapis albo więcej powtórzeń.` },
  { q: R`Największa wartość własna macierzy $X^{\top}X$ wynosi $\mu_{\max}=100$, a najmniejsza $\mu_{\min}=0.01$. Oblicz wskaźnik uwarunkowania macierzy $X^{\top}X+\lambda I$ dla $\lambda=1$.`, num: 100, tol: 1e-3,
    why: R`Każda wartość własna rośnie o $\lambda$: $\kappa=\dfrac{100+1}{0.01+1}=\dfrac{101}{1.01}=100$. Bez regularyzacji było $100/0.01=10\,000$, czyli sto razy więcej.` },
  { q: R`Co dzieje się z wagami regresji grzbietowej, gdy współczynnik $\lambda$ rośnie bez ograniczeń?`, opts: ['Dążą do zera i model przewiduje dla każdej próbki tę samą wartość średnią.', 'Dążą do rozwiązania metody najmniejszych kwadratów.', 'Rosną bez ograniczeń.', 'Nie zmieniają się, zmienia się tylko wyraz wolny.'], ok: 0,
    why: R`Kara dominuje nad błędem dopasowania, więc najtaniej jest wyzerować wagi. Zostaje sam wyraz wolny, którego kara nie obejmuje. To niedopasowanie (underfitting): model jest zbyt prosty.` },
  { q: R`Dla bardzo małego $\lambda$ błąd na danych uczących jest mały, a na walidacyjnych duży. Jak nazywa się ta sytuacja i co należy zrobić?`, opts: ['Niedopasowanie: zmniejszyć $\\lambda$.', 'Nadmierne dopasowanie: zwiększyć $\\lambda$.', 'Złe uwarunkowanie: zwiększyć współczynnik uczenia.', 'Prawidłowe dopasowanie: nic nie zmieniać.'], ok: 1,
    why: R`Model dopasował się do szumu danych uczących, więc na nowych danych zawodzi. To nadmierne dopasowanie (overfitting). Większa kara zmniejsza wagi i zwykle obniża błąd walidacyjny, aż do pewnej wartości $\lambda$, po której zaczyna on znowu rosnąć.` },
  { q: R`Zbiór uczący ma $n=1000$ próbek, a porcja $B=50$. Ile kroków spadku gradientu zostanie wykonanych w trzech epokach?`, num: 60, tol: 1e-3,
    why: R`Jedna epoka to $1000/50=20$ kroków, więc trzy epoki to $60$ kroków. Dla porcji obejmującej cały zbiór byłyby to tylko $3$ kroki.` },
  { q: R`Dlaczego koszt uczenia z porcjami po jednej próbce „drga”, zamiast gładko maleć?`, opts: ['Bo współczynnik uczenia zmienia się losowo.', 'Bo gradient z jednej próbki jest tylko przybliżeniem gradientu z całego zbioru i w minimum nie jest równy zeru.', 'Bo funkcja kosztu przestaje być wypukła.', 'Bo błędy zaokrągleń są większe dla małych porcji.'], ok: 1,
    why: R`Gradient z porcji wskazuje przeciętnie we właściwą stronę, ale w każdym kroku nieco inną. Nawet w minimum kosztu całego zbioru pojedyncza próbka „ciągnie” wagi w swoją stronę, więc punkt krąży wokół minimum. Rozrzut maleje, gdy rośnie porcja albo maleje współczynnik uczenia.` },
  { q: R`Jeden losowy start trafia do doliny minimum globalnego z prawdopodobieństwem $p=0.2$. Oblicz prawdopodobieństwo, że uda się to przynajmniej jednemu z $m=10$ niezależnych startów.`, num: 1 - 0.8 ** 10, tol: 0.01,
    why: R`Wszystkie starty zawodzą z prawdopodobieństwem $(1-p)^m=0.8^{10}\approx 0.107$, więc przynajmniej jeden trafia z prawdopodobieństwem $1-0.107\approx 0.893$.` },
  { q: R`Optymalizator lokalny zakończył pracę w punkcie, w którym gradient jest równy zeru. Co z tego wynika?`, opts: ['Znaleziono minimum globalne.', 'Znaleziono punkt stacjonarny: może to być minimum lokalne, a o tym, czy jest najlepsze, gradient nic nie mówi.', 'Funkcja kosztu jest wypukła.', 'Punkt startowy był dobrze wybrany.'], ok: 1,
    why: R`Zerowy gradient mają wszystkie dna dolin, niezależnie od ich głębokości. Aby porównać doliny, trzeba porównać wartości funkcji kosztu w ich minimach, a do tego potrzeba kilku startów.` },
  { q: R`Klasyfikator wykrył $40$ z $50$ rzeczywistych przypadków choroby. Oblicz jego czułość.`, num: 0.8, tol: 1e-3,
    why: R`Czułość to $\text{TP}/(\text{TP}+\text{FN})=40/(40+10)=0.8$. Dziesięć przeoczonych przypadków to wyniki fałszywie ujemne.` },
  { q: R`Co oznacza pole pod krzywą ROC równe $0.5$?`, opts: ['Model myli się w połowie przypadków klasy dodatniej.', 'Model nie rozróżnia klas lepiej niż losowe zgadywanie.', 'Próg decyzji ustawiono na $0.5$.', 'Model jest idealny dla połowy progów.'], ok: 1,
    why: R`Pole $0.5$ odpowiada przekątnej wykresu: wynik modelu nie niesie informacji o klasie. Pole $1$ oznacza, że istnieje próg bezbłędnie rozdzielający klasy.` },
];

function PracticePage(part) { const p = PRACTICE.parts.find(x => x.id === part) || PRACTICE.parts[0]; return p.make(); }
const prHead = (root, n, title) => root.append(el('h2', 'pr-h', `<i>Część ${n}</i>${title}`));
/* a goal checked live against the state of the experiment; reaching it once is remembered */
function Challenge(id, text) {
  const c = el('section', 'card chal'); c.innerHTML = `<h3 class="card-h">Wyzwanie</h3><div class="chal-in"><div class="chal-q">${md(text)}</div><p class="chal-s" role="status"></p></div>`;
  const s = c.querySelector('.chal-s'); let was = Store.get('ch:' + id, false);
  return { el: c, set(ok, msg) { if (ok && !was) { was = true; Store.set('ch:' + id, true); } s.className = 'chal-s' + (ok ? ' ok' : ''); s.innerHTML = (ok ? '<b>✓ Cel osiągnięty.</b> ' : was ? '<b>Cel był już raz osiągnięty.</b> Teraz: ' : '<b>Jeszcze nie.</b> ') + msg; } };
}
/* Polish plural: 1 start, 2 starty, 5 startów */
const plN = (n, one, few, many) => `${n} ${n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)) ? few : many}`;
const pct = v => (100 * v).toFixed(1).replace(/\.0$/, '') + '%';

/* =====================================================================
   Part 1: ready-made solvers and the uncertainty of fitted parameters
   ===================================================================== */
function PrFit() {
  const VIEW = { 300: [62, 78, 101.5, 106.5], 120: [40, 110, 84, 116], 60: [10, 170, 40, 140] }, NREP = 200, TRUE = [PM.HR.tau, PM.HR.yinf];
  const S = { T: 300, sigma: 3, seed: 1, d: null, F: null, reps: null, cov: null, probe: null };
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-fit';
  prHead(root, 1, PRACTICE.parts[0].title);
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** We wstępie do pomiarów tętna po biegu dopasowaliśmy krzywą $\hat{y}(t)=y_{\infty}+(y_0-y_{\infty})\,e^{-t/\tau}$ i odczytaliśmy stałą czasową $\tau$. Biegaczka powtarza pomiar po sześciu tygodniach treningu i dostaje nieco mniejszą wartość.

**Pytanie.** Czy to poprawa, czy przypadek? Każdy pomiar zawiera szum, więc powtórzony w tych samych warunkach dałby trochę inny wynik. Trzeba wiedzieć, o ile inny: to jest niepewność oszacowania.

**Narzędzie.** W codziennej pracy nie pisze się własnego optymalizatora: używa się sprawdzonych funkcji bibliotecznych. Funkcja dopasowująca krzywą zwraca dwa wyniki. Pierwszy to parametry. Drugi to macierz kowariancji parametrów (covariance matrix):

$$\Sigma=\hat\sigma^2\,(J^{\top}J)^{-1},\qquad \hat\sigma^2=\frac{1}{n-2}\sum_i r_i^2$$

Tutaj $J$ to jakobian reszt w punkcie rozwiązania, ten sam, z którego korzysta metoda Gaussa–Newtona, a $\hat\sigma$ to rozrzut reszt. Liczba $2$ w mianowniku to liczba dopasowanych parametrów.

**Niepewność.** Pierwiastek z elementu przekątnej to niepewność parametru, nazywana błędem standardowym (standard error): $\sigma_{\tau}=\sqrt{\Sigma_{00}}$ oraz $\sigma_{y}=\sqrt{\Sigma_{11}}$. Wynik zapisuje się jako $\tau\pm\sigma_{\tau}$.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Trzy gotowe narzędzia z modułu <code>scipy.optimize</code></h3>
      <div class="tblw"><table class="tbl pr-tools"><thead><tr><th>Funkcja</th><th>Co podajesz</th><th>Co dostajesz</th></tr></thead><tbody>
        <tr><td><code>minimize</code></td><td>dowolną funkcję kosztu, która zwraca jedną liczbę, oraz punkt startowy</td><td>punkt minimum i wartość kosztu</td></tr>
        <tr><td><code>least_squares</code></td><td>funkcję, która zwraca wektor reszt, oraz punkt startowy</td><td>parametry, reszty i jakobian</td></tr>
        <tr><td><code>curve_fit</code></td><td>wzór modelu, dane pomiarowe i punkt startowy</td><td>parametry i ich macierz kowariancji</td></tr></tbody></table></div>
      <p class="note">W środku działają metody z poprzednich tematów w dopracowanej postaci. <code>minimize</code> używa domyślnie metody quasi-newtonowskiej (BFGS, a przy ograniczeniach na parametry L-BFGS-B): zamiast obliczać hesjan, buduje jego przybliżenie z kolejnych gradientów. Dwie pozostałe funkcje rozwiązują zadanie najmniejszych kwadratów odmianami metody Gaussa–Newtona z tłumieniem (temat 6): metodą Levenberga–Marquardta albo metodą obszaru zaufania (trust region).</p></div>`;

  // ---------- the experiment
  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const dur = Chips({ label: 'Długość zapisu', aria: 'długość zapisu', value: 300, options: [{ v: 300, label: '5 minut' }, { v: 120, label: '2 minuty' }, { v: 60, label: '1 minuta' }] });
  const sS = Slider({ label: R`Szum pomiaru $\sigma$ [ud./min]`, aria: 'odchylenie standardowe szumu', min: 1, max: 6, step: 0.5, value: 3 });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Pomiar</h3>'; c1.append(dur.el, sS.el);
  c1.append(el('small', 'fix3', 'Jeden pomiar na sekundę. Dane są symulowane: prawdziwe wartości parametrów wynoszą 70 s i 104 ud./min, dzięki czemu można sprawdzić, jak często dopasowanie trafia.'));
  const bNew = Btn('Nowy pomiar', 'pri', () => { S.seed++; measure(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; S.cov = null; draw(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Powtarzanie pomiaru</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(row);
  c2.append(el('small', 'fix3', 'W rzeczywistości pomiar wykonuje się raz. Symulacja pozwala powtórzyć go wiele razy i zobaczyć rozrzut wyników, który niepewność ma przewidywać.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pD = new Plot({ xlabel: R`t\ [\text{s}]`, ylabel: R`y\ [\text{ud./min}]`, aria: 'Pomiary tętna po biegu i dopasowana krzywa' });
  const pP = new Plot({ xlabel: R`\tau\ [\text{s}]`, ylabel: R`y_{\infty}`, aria: 'Oszacowania parametrów na płaszczyźnie: stała czasowa i poziom końcowy' });
  const dCard = plotCard('Dane i dopasowana krzywa', pD, legend([['dot', C.black, 'pomiary'], ['line', C.green, R`dopasowany model $\hat{y}(t)$`], ['dash', C.red, 'krzywa dla wskazanych parametrów'], ['line', C.ghost, 'krzywe z powtórzonych pomiarów'], ['dash', C.ink3, 'koniec zapisu']]));
  dCard.append(el('p', 'note', 'Gdy zapis jest krótszy niż 5 minut, krzywe narysowano także poza nim: widać, jak pewne jest przewidywanie dalszego przebiegu.'));
  const pCard = plotCard('Oszacowania parametrów <small>kliknij, aby zobaczyć krzywą dla wskazanej pary</small>', pP,
    legend([['dot', C.green, 'wynik bieżącego pomiaru'], ['line', C.green, R`obszar niepewności $1\sigma$`], ['dash', C.green, R`obszar $2\sigma$`], ['dot', C.ink3, 'wyniki powtórzeń'], ['star', C.black, 'wartości prawdziwe'], ['ring', C.red, 'wskazane parametry']]));
  pCard.append(el('p', 'note', 'Elipsy obliczono z macierzy kowariancji jednego, bieżącego pomiaru. Krzyż pokazuje przedziały: stała czasowa plus minus jej niepewność i poziom końcowy plus minus jego niepewność. Zakres osi zależy od długości zapisu.'));
  const plots = el('div', 'plots'); plots.append(dCard, pCard);
  const stats = Stats([['tau', R`Stała czasowa $\tau\pm\sigma_{\tau}$`, 'perr'], ['yinf', R`Poziom końcowy $y_{\infty}\pm\sigma_{y}$`, 'perr'], ['rho', R`Korelacja oszacowań $\rho$`, 'corr'], ['s', R`Rozrzut reszt $\hat\sigma$`, 'sigma'], ['c1', 'Trafienia przedziału ±1σ w powtórzeniach', null], ['c2', 'Trafienia przedziału ±2σ w powtórzeniach', null]]);
  const chal = Challenge('praktyka-niepewnosc', R`Biegaczka chce skrócić pomiar do najwyżej 2 minut, a mimo to znać stałą czasową z niepewnością nie większą niż $2$ s. Dobierz długość zapisu i szum czujnika, przy których to się udaje.`);
  const res = el('section', 'card pr-res');
  main.append(status, plots, stats.el, chal.el, res);
  lab.append(side, main);

  const fit = (seed, T, sigma) => { const d = PM.hrData(M.rng(seed), T, sigma); return { d, F: PM.hrFit(d.t, d.y) }; };
  function measure() { const r = fit(1000 + S.seed, S.T, S.sigma); S.d = r.d; S.F = r.F; S.probe = null; status.textContent = 'Wykonano jeden pomiar i dopasowano model. Niepewności obliczono z macierzy kowariancji tego jednego dopasowania.'; draw(); }
  function repeat() {
    const g = M.rng(7000 + S.seed); S.reps = [];
    for (let k = 0; k < NREP; k++) { const d = PM.hrData(g, S.T, S.sigma), F = PM.hrFit(d.t, d.y); S.reps.push(F); }
    const hit = k => S.reps.filter(F => Math.abs(F.p[0] - TRUE[0]) <= k * F.se[0]).length / NREP;
    S.cov = [hit(1), hit(2)];
    status.textContent = `Pomiar powtórzono ${NREP} razy, za każdym razem z nowym szumem. Rozrzut stałej czasowej w powtórzeniach: ${num(PM.sdev(S.reps.map(F => F.p[0])), 3)} s; niepewność obliczona z jednego pomiaru: ${num(S.F.se[0], 3)} s.`;
    draw();
  }
  const ellipse = (F, k) => { const l11 = Math.sqrt(F.cov[0][0]), l21 = F.cov[0][1] / l11, l22 = Math.sqrt(Math.max(0, F.cov[1][1] - l21 * l21)); return Array.from({ length: 73 }, (_, i) => { const a = i * Math.PI / 36; return [F.p[0] + k * l11 * Math.cos(a), F.p[1] + k * (l21 * Math.cos(a) + l22 * Math.sin(a))]; }); };
  function draw() {
    const F = S.F, pts = S.d.t.map((t, i) => [t, S.d.y[i]]);
    pD.setView(0, 300, 85, 185);
    pD.draw = q => {
      if (S.reps) S.reps.slice(0, 40).forEach(r => q.fn(t => PM.hrModel(r.p, t), { color: C.ghost, width: 1, alpha: 0.55, n: 60 }));
      q.dots(pts, { color: C.black, r: 2, alpha: 0.6 });
      if (S.T < 300) q.vline(S.T, { dash: [5, 4], color: C.ink3 });
      if (S.probe) q.fn(t => PM.hrModel(S.probe, t), { color: C.red, width: 2, dash: [6, 4], n: 200 });
      q.fn(t => PM.hrModel(F.p, t), { color: C.green, width: 2.8, n: 200 });
    };
    pD.render();
    pP.setView(...VIEW[S.T]);
    pP.draw = q => {
      if (S.reps) q.dots(S.reps.map(r => r.p), { color: C.ink3, r: 2.2, alpha: 0.5 });
      q.path(ellipse(F, 2), { color: C.green, width: 1.6, dash: [6, 4] }); q.path(ellipse(F, 1), { color: C.green, width: 2.4 });
      q.seg(F.p[0] - F.se[0], F.p[1], F.p[0] + F.se[0], F.p[1], { color: C.green, width: 1.4 }); q.seg(F.p[0], F.p[1] - F.se[1], F.p[0], F.p[1] + F.se[1], { color: C.green, width: 1.4 });
      q.star(TRUE[0], TRUE[1]); q.dots([F.p], { color: C.green, r: 5.5, stroke: '#fff', lw: 1.5 });
      if (S.probe) q.dots([S.probe], { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 });
    };
    pP.render();
    stats.set({ tau: `${num(F.p[0], 4)} ± ${num(F.se[0], 2)} s`, yinf: `${num(F.p[1], 4)} ± ${num(F.se[1], 2)}`, rho: num(F.rho, 3), s: num(F.s, 3) + ' ud./min',
      c1: S.cov ? pct(S.cov[0]) : '—', c2: S.cov ? pct(S.cov[1]) : '—' });
    res.innerHTML = `<h3 class="card-h">To samo w Pythonie</h3><div class="pr-res-in"><div>${pyBlock(['import numpy as np', 'from scipy.optimize import curve_fit', '', 'def model(t, tau, y_inf):', '    return y_inf + (172 - y_inf) * np.exp(-t / tau)', '', 'popt, pcov = curve_fit(model, t, y, p0=[50, 110])', 'perr = np.sqrt(np.diag(pcov))'], { label: 'Dopasowanie krzywej funkcją curve_fit' })}</div>
      <div><div class="dm">${K(R`\Sigma=` + tm(F.cov, 3), true)}</div><div class="dm">${K(al(R`\sigma_{\tau}`, R`\sqrt{${tn(F.cov[0][0], 3)}}`, tn(F.se[0], 3)), true)}</div>
      <p class="note">Macierz kowariancji i niepewność dla danych z wykresu, obliczone na tej stronie tym samym wzorem, którego używa <code>curve_fit</code>. Punkt startowy <code>p0</code> jest potrzebny, bo zadanie jest nieliniowe: zły start może zaprowadzić metodę do innego rozwiązania albo ją zatrzymać.</p></div></div>`;
    bClr.disabled = !S.reps;
    chal.set(S.T <= 120 && F.se[0] <= 2, `zapis ${{ 60: '1 minuta', 120: '2 minuty', 300: '5 minut (za długi)' }[S.T]}, szum ${num(S.sigma, 2)} ud./min, niepewność stałej czasowej ${num(F.se[0], 3)} s.`);
  }
  const rmsOf = p => Math.sqrt(S.d.t.reduce((s, t, i) => s + (PM.hrModel(p, t) - S.d.y[i]) ** 2, 0) / S.d.t.length);
  pP.pickable((x, y) => { S.probe = [Math.max(3, x), y]; draw(); status.textContent = `Wskazano parametry ${num(S.probe[0], 3)} s i ${num(S.probe[1], 4)} ud./min: typowa reszta tej krzywej to ${num(rmsOf(S.probe), 3)} ud./min, a krzywej najlepiej dopasowanej ${num(rmsOf(S.F.p), 3)} ud./min.`; });
  dur.onchange = v => { S.T = v; S.reps = null; S.cov = null; measure(); };
  sS.oninput = v => { S.sigma = v; S.reps = null; S.cov = null; measure(); };
  root._live = () => { const F = S.F; return { tau: `$\\tau=${tn(F.p[0], 4)}$ s`, yinf: `$y_{\\infty}=${tn(F.p[1], 4)}$ ud./min`, y0: `$y_0=${PM.HR.y0}$ ud./min`, nmeas: `$n=${F.n}$`,
    perr: `$\\sigma_{\\tau}=${tn(F.se[0], 3)}$ s, $\\sigma_{y}=${tn(F.se[1], 3)}$ ud./min`, corr: `$\\rho=${tn(F.rho, 3)}$`, sigma: `szum dodany do danych: $${tn(S.sigma, 2)}$ ud./min; rozrzut reszt po dopasowaniu: $${tn(F.s, 3)}$ ud./min`, pcov: `$\\Sigma=${tm(F.cov, 3)}$` }; };

  const set = (T, s) => { dur.set(T, false); sS.set(s, false); S.T = T; S.sigma = s; S.reps = null; S.cov = null; measure(); };
  const A = fit(1001, 300, 3).F, B1 = fit(1001, 60, 3).F, C6 = fit(1001, 300, 6).F, dse = Math.hypot(A.se[0], A.se[0]);
  const missions = Missions('praktyka-niepewnosc', [
    { t: 'Co znaczy „plus minus”', q: R`Ustaw zapis 5-minutowy i szum $3$ ud./min, a potem powtórz pomiar ${NREP} razy. **Zastanów się:** w jakiej części powtórzeń przedział $\tau\pm\sigma_{\tau}$ obejmie prawdziwą wartość $70$ s? A przedział dwa razy szerszy?`,
      acts: [[`5 minut, szum 3, ${NREP} powtórzeń`, () => { set(300, 3); repeat(); }]],
      a: R`W około dwóch trzecich powtórzeń (dokładnie w $68\%$ dla błędów o rozkładzie normalnym), a dla przedziału $\pm 2\sigma_{\tau}$ w około $95\%$. Niepewność obliczona z jednego pomiaru przewiduje więc rozrzut wielu pomiarów: chmura punktów ma ten sam kształt i rozmiar co elipsy. Elipsy są przesunięte względem gwiazdki, bo bieżący pomiar sam jest jednym z losowych wyników. Zapis „$\tau=${tn(A.p[0], 3)}\pm${tn(A.se[0], 2)}$ s” nie znaczy, że prawdziwa wartość na pewno leży w tym przedziale.` },
    { t: 'Skąd bierze się niepewność', q: R`Zmieniaj szum pomiaru przy tej samej długości zapisu. **Zastanów się:** jak zmienia się niepewność stałej czasowej, gdy szum rośnie dwukrotnie? Czy zmienia się kształt elipsy?`,
      acts: [['Szum 3', () => set(300, 3)], ['Szum 6', () => set(300, 6)]],
      a: R`Niepewność jest proporcjonalna do szumu: dla szumu $3$ ud./min wynosi około $${tn(A.se[0], 2)}$ s, a dla $6$ ud./min około $${tn(C6.se[0], 2)}$ s. Wynika to ze wzoru $\Sigma=\hat\sigma^2\,(J^{\top}J)^{-1}$: rozrzut reszt skaluje całą macierz. Kształt i nachylenie elipsy pozostają takie same, bo zależą od jakobianu, czyli od modelu i od chwil pomiaru, a nie od szumu.` },
    { t: 'Które krzywe są prawie równie dobre', q: R`Klikaj na wykresie oszacowań: najpierw wewnątrz elipsy, wzdłuż jej dłuższej osi, a potem tuż obok niej, w poprzek. Czerwona krzywa na wykresie danych odpowiada wskazanej parze parametrów. **Zastanów się:** dlaczego elipsa jest wydłużona właśnie w tym kierunku?`,
      acts: [['5 minut, szum 3', () => set(300, 3)]],
      a: R`Punkty wzdłuż dłuższej osi elipsy dają krzywe, które prawie pokrywają się z najlepszą: typowa reszta rośnie najwyżej o setne części uderzenia na minutę. Dłuższą stałą czasową kompensuje tam niższy poziom końcowy. Podobne przesunięcie na wykresie w poprzek elipsy wyraźnie odsuwa krzywą od pomiarów. Elipsa niepewności to zbiór par parametrów, których dane nie potrafią odróżnić od najlepszej, czyli przekrój doliny kosztu tuż nad jej dnem.` },
    { t: 'Krótszy zapis', q: R`Skróć zapis do 1 minuty i powtórz pomiar ${NREP} razy. Liczba pomiarów maleje pięciokrotnie. **Zastanów się:** czy niepewność też rośnie kilkukrotnie? Co dzieje się z krzywymi po zakończeniu zapisu?`,
      acts: [[`1 minuta, ${NREP} powtórzeń`, () => { set(60, 3); repeat(); }], [`2 minuty, ${NREP} powtórzeń`, () => { set(120, 3); repeat(); }]],
      a: R`Rośnie kilkunastokrotnie: z około $${tn(A.se[0], 2)}$ s do około $${tn(B1.se[0], 2)}$ s. W pierwszej minucie tętno jeszcze nie zbliża się do poziomu końcowego, więc dane nie mówią, gdzie ten poziom leży. Krzywa o dłuższej stałej czasowej i niższym poziomie końcowym pasuje do nich prawie tak samo dobrze jak krzywa o krótszej stałej i wyższym poziomie. Widać to na trzy sposoby: korelacja jest bliska $-1$ (tutaj $${tn(B1.rho, 3)}$), elipsa jest długa i ukośna, a krzywe z powtórzeń rozchodzą się zaraz za końcem zapisu. To ta sama wydłużona dolina kosztu, którą pokazywał wstęp. O niepewności decyduje nie tylko liczba pomiarów, lecz także to, czy obejmują one fragment przebiegu, w którym parametr ma wpływ.` },
    { t: 'Poprawa czy przypadek', q: R`Przed cyklem treningów dopasowanie dało $\tau=70.1\pm${tn(A.se[0], 2)}$ s, a po nim $64.0\pm${tn(A.se[0], 2)}$ s (zapisy 5-minutowe). **Zastanów się:** czy różnica jest większa, niż można oczekiwać po samym szumie? Jak zmieniłby się wniosek dla zapisów 1-minutowych?`,
      a: R`Różnica wynosi $6.1$ s. Niepewność różnicy dwóch niezależnych wyników to $\sqrt{\sigma_1^2+\sigma_2^2}=\sqrt{${tn(A.se[0], 2)}^2+${tn(A.se[0], 2)}^2}\approx${tn(dse, 2)}$ s, więc różnica jest około $${tn(6.1 / dse, 2)}$ razy większa od swojej niepewności. Tak duża różnica rzadko powstaje przypadkiem: poprawa jest wiarygodna. Dla zapisów 1-minutowych niepewność każdego wyniku to kilkanaście sekund i ta sama różnica niczego by nie dowodziła.` },
  ]);
  const warn = el('div', '', box('warn', 'Kiedy niepewność jest zbyt optymistyczna', R`Wzór na macierz kowariancji zakłada, że model jest poprawny, a błędy kolejnych pomiarów są niezależne i mają jednakowy rozrzut. Prawdziwy zapis tętna tych warunków nie spełnia: tętno waha się powoli, więc sąsiednie pomiary mylą się w tę samą stronę. Trzysta takich pomiarów niesie mniej informacji niż trzysta niezależnych, a obliczona niepewność jest wtedy zaniżona. Wynik „plus minus” warto traktować jako dolne oszacowanie i, gdy to możliwe, sprawdzić go powtórzeniem pomiaru.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, warn);
  measure();
  return { el: root };
}

/* =====================================================================
   Part 2: ridge regression
   ===================================================================== */
function PrRidge() {
  const N = 40, VIEW = [-1.6, 4.4, -1.6, 4.4], NREP = 200, LMIN = 1e-3, LMAX = 1e4;
  const S = { seed: 3, D: null, lam: LMIN, reps: null };
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-ridge';
  prHead(root, 2, PRACTICE.parts[1].title);
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zegarek ma szacować wydatek energetyczny podczas biegu, w kilokaloriach na minutę. Wartości odniesienia zmierzono w laboratorium w ${N} jednominutowych odcinkach. Zegarek zapisał w tym czasie dwie cechy: tętno $z_1$ i kadencję $z_2$ (obie po standaryzacji). Model jest liniowy: $\hat{y}=b+w_1 z_1+w_2 z_2$.

**Kłopot.** Im szybszy bieg, tym wyższe i tętno, i kadencja. Cechy są prawie współliniowe (collinear): niosą niemal tę samą informację. Dane dobrze wyznaczają sumę wag, ale prawie nic nie mówią o tym, jak rozdzielić ją między $w_1$ i $w_2$. Mapa kosztu ma długą, płaską dolinę, a jej minimum przesuwa się daleko przy drobnej zmianie danych.

**Rozwiązanie.** Do kosztu dodaje się karę za duże wagi. To regularyzacja grzbietowa (ridge regression), nazywana też karą $L_2$:

$$f(\mathbf{w})=\lVert X\mathbf{w}-\mathbf{y}\rVert^2+\lambda\,\lVert\mathbf{w}\rVert^2$$

Przyrównanie gradientu do zera daje układ równań normalnych, w którym do przekątnej macierzy dodano $\lambda$:

$$(X^{\top}X+\lambda I)\,\mathbf{w}=X^{\top}\mathbf{y}$$

**Uwarunkowanie.** Wartości własne macierzy $X^{\top}X$ to krzywizny doliny. Dodanie $\lambda$ zwiększa każdą z nich o $\lambda$, więc wskaźnik uwarunkowania maleje:

$$\kappa(X^{\top}X+\lambda I)=\frac{\mu_{\max}+\lambda}{\mu_{\min}+\lambda}$$

Dla $\lambda>0$ układ ma rozwiązanie nawet wtedy, gdy dwie cechy są identyczne.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane kalibracyjne</h3>
      <dl class="kvs"><div class="kv"><dt>Odcinki pomiarowe</dt><dd>${N}, po 1 minucie</dd></div><div class="kv"><dt>Cechy</dt><dd>tętno, kadencja</dd></div><div class="kv"><dt>Korelacja cech</dt><dd class="pr-r">—</dd></div><div class="kv"><dt>Wielkość przewidywana</dt><dd>wydatek energetyczny [kcal/min]</dd></div></dl>
      <p class="note">Dane są symulowane. Wygenerowano je z modelu o wagach $w_1=${PM.EE2.w[0]}$ i $w_2=${PM.EE2.w[1]}$, do którego dodano szum o odchyleniu standardowym ${PM.EE2.sigma} kcal/min. Dzięki temu wiadomo, jakie wagi są prawdziwe.</p>
      <p class="note"><strong>Wyraz wolny.</strong> Kara obejmuje tylko wagi cech. Wyrazu wolnego $b$ się nie karze: po standaryzacji cech jest on równy średniemu wydatkowi energetycznemu i nie zależy od $\lambda$. W macierzy kary odpowiada temu zero w miejscu kolumny jedynek.</p></div>`;
  story.querySelectorAll('.note').forEach(n => { n.innerHTML = mdi(n.innerHTML); });

  // ---------- experiment A: two features, the cost map
  const labA = el('div', 'lab'), sideA = el('aside', 'lab-side'), mainA = el('div', 'lab-main');
  const lS = Slider({ label: R`Współczynnik regularyzacji $\lambda$`, aria: 'współczynnik regularyzacji lambda', min: LMIN, max: LMAX, value: LMIN, log: true, sig: 3 });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Siła kary</h3>'; c1.append(lS.el);
  c1.append(el('small', 'fix3', 'Skala suwaka jest logarytmiczna. Najmniejsza wartość, 0.001, praktycznie oznacza brak regularyzacji, czyli zwykłą metodę najmniejszych kwadratów.'));
  const bNew = Btn('Nowa kalibracja', 'pri', () => { S.seed++; S.reps = null; calib(); }), bRep = Btn(`Powtórz ${NREP} razy`, '', () => repeat()), bClr = Btn('Usuń powtórzenia', 'link', () => { S.reps = null; drawA(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Powtarzanie kalibracji</h3>'; const row = el('div', 'btns'); row.append(bNew, bRep, bClr); c2.append(row);
  c2.append(el('small', 'fix3', `Każda kalibracja to ${N} nowych odcinków z tym samym, prawdziwym związkiem między cechami a wydatkiem energetycznym.`));
  sideA.append(c1, c2);
  const statusA = el('p', 'status'); statusA.setAttribute('role', 'status');
  const pM = new Plot({ xlabel: 'w_1', ylabel: 'w_2', equal: true, aria: 'Mapa kosztu z karą w funkcji dwóch wag' });
  const pK = new Plot({ xlabel: R`\lambda`, ylabel: R`\kappa`, xlog: true, ylog: true, aria: 'Wskaźnik uwarunkowania w funkcji współczynnika regularyzacji' });
  const mCard = plotCard('Mapa kosztu z karą <small>jeden punkt to jedna para wag</small>', pM,
    legend([['star', C.black, 'minimum dla bieżącego λ'], ['line', C.green, 'droga minimum, gdy λ rośnie'], ['ring', C.red, 'wagi prawdziwe'], ['dot', C.ink3, 'powtórzenia bez kary'], ['dot', C.green, 'powtórzenia z karą']]));
  mCard.append(el('p', 'note', 'Krzyżyk oznacza punkt zerowy, do którego kara przyciąga wagi. Poziomice narysowano dla bieżącej kalibracji i bieżącego λ.'));
  const kCard = plotCard(R`Wskaźnik uwarunkowania macierzy $X^{\top}X+\lambda I$ <small>kliknij, aby ustawić λ</small>`, pK, legend([['line', C.green, R`$\kappa$ w funkcji $\lambda$`], ['dot', C.black, 'bieżące λ']]));
  kCard.append(el('p', 'note', 'Obie osie są logarytmiczne. Wskaźnik maleje do 1: poziomice stają się okręgami.'));
  const plotsA = el('div', 'plots'); plotsA.append(mCard, kCard);
  const statsA = Stats([['w1', R`Waga tętna $w_1$`, 'wcoef'], ['w2', R`Waga kadencji $w_2$`, 'wcoef'], ['nw', R`Norma wag $\lVert\mathbf{w}\rVert$`, 'norm'], ['k', R`Wskaźnik uwarunkowania $\kappa$`, 'kappa'], ['e', 'Błąd na danych kalibracyjnych', 'rmsev'], ['sd', R`Rozrzut $w_1$: bez kary | z karą`, null]]);
  mainA.append(statusA, plotsA, statsA.el); labA.append(sideA, mainA);

  const sol = (D, lam) => PM.ridge(D.G, D.b, lam);
  function calib() { S.D = PM.ee2Data(M.rng(S.seed), N); story.querySelector('.pr-r').textContent = num(S.D.G[0][1] / N, 3); statusA.textContent = 'Wykonano jedną kalibrację. Przesuwaj suwak i obserwuj, jak zmienia się kształt doliny oraz położenie minimum.'; drawA(); }
  function repeat() { const g = M.rng(500 + S.seed); S.reps = Array.from({ length: NREP }, () => PM.ee2Data(g, N)); statusA.textContent = `Kalibrację powtórzono ${NREP} razy. Szare punkty to minima bez kary, zielone to minima z karą o bieżącej wartości λ.`; drawA(); }
  function drawA() {
    const D = S.D, lam = S.lam, w = sol(D, lam), yy = D.yc.reduce((s, v) => s + v * v, 0);
    const F = p => (D.G[0][0] + lam) * p[0] * p[0] + 2 * D.G[0][1] * p[0] * p[1] + (D.G[1][1] + lam) * p[1] * p[1] - 2 * (D.b[0] * p[0] + D.b[1] * p[1]) + yy;
    const fmin = F(w), top = Math.max(...[[VIEW[0], VIEW[2]], [VIEW[1], VIEW[2]], [VIEW[0], VIEW[3]], [VIEW[1], VIEW[3]]].map(F)), levels = Array.from({ length: 12 }, (_, j) => fmin + (top - fmin) * ((j + 1) / 13) ** 2.3);
    const path = Array.from({ length: 141 }, (_, i) => sol(D, 10 ** (-3 + 7 * i / 140)));
    pM.setView(...VIEW);
    pM.draw = q => {
      q.contour(`ridge|${S.seed}|${lam}`, F, levels, { n: 90 });
      if (S.reps) { q.dots(S.reps.map(R_ => sol(R_, LMIN)), { color: C.ink3, r: 2, alpha: 0.5 }); q.dots(S.reps.map(R_ => sol(R_, lam)), { color: C.green, r: 2, alpha: 0.55 }); }
      q.path(path, { color: C.green, width: 2.2 }); q.dots([[0, 0]], { shape: 'x', color: C.ink2, r: 5 });
      q.dots([PM.EE2.w], { fill: null, stroke: C.red, color: C.red, r: 6, lw: 2.2 }); q.star(w[0], w[1]);
    };
    pM.render();
    pK.setView(LMIN, LMAX, 0.8, 200);
    pK.draw = q => { q.fn(l => PM.kappa(D.ev, l), { color: C.green, width: 2.6, n: 160 }); q.vline(lam, { dash: [5, 4] }); q.dots([[lam, PM.kappa(D.ev, lam)]], { color: C.black, r: 5.5, stroke: '#fff', lw: 1.5 }); };
    pK.render();
    const sd = l => num(PM.sdev(S.reps.map(R_ => sol(R_, l)[0])), 2);
    statsA.set({ w1: num(w[0], 3), w2: num(w[1], 3), nw: num(M.norm(w), 3), k: num(PM.kappa(D.ev, lam), 3), e: num(Math.sqrt((F(w) - lam * (w[0] ** 2 + w[1] ** 2)) / N), 3) + ' kcal/min', sd: S.reps ? `${sd(LMIN)} | ${sd(lam)}` : '—' });
    bClr.disabled = !S.reps;
  }
  lS.oninput = v => { S.lam = v; drawA(); };
  pK.pickable(x => lS.set(Math.max(LMIN, Math.min(LMAX, x))));

  // ---------- experiment B: twelve features, validation curve
  const SEED12 = 1, P12 = {}, LAMS = Array.from({ length: 57 }, (_, i) => 10 ** (-3 + i / 8));
  const prep = n => P12[n] || (P12[n] = (() => { const D = PM.ee12Data(SEED12, n), rows = LAMS.map(l => D.at(l)); let bi = 0; rows.forEach((r, i) => { if (r.va < rows[bi].va) bi = i; }); return { D, rows, best: LAMS[bi] }; })());
  const T = { n: 40, lam: 0.01 };
  const labB = el('div', 'lab'), sideB = el('aside', 'lab-side'), mainB = el('div', 'lab-main');
  const nC = Chips({ label: 'Liczba odcinków uczących', aria: 'liczba odcinków uczących', value: 40, options: [{ v: 20, label: '20' }, { v: 40, label: '40' }, { v: 200, label: '200' }] });
  const l2 = Slider({ label: R`Współczynnik regularyzacji $\lambda$`, aria: 'współczynnik regularyzacji lambda dla dwunastu cech', min: LMIN, max: LMAX, value: T.lam, log: true, sig: 3 });
  const bBest = Btn('Ustaw najlepsze λ', 'sm', () => { l2.set(prep(T.n).best); });
  const c3 = el('section', 'card'); c3.innerHTML = '<h3 class="card-h">Model z dwunastoma cechami</h3>'; c3.append(nC.el, l2.el, bBest);
  c3.append(el('small', 'fix3', 'Dane dzieli się na trzy części. Na uczących dopasowuje się wagi, na walidacyjnych wybiera się λ, a testowe służą wyłącznie do końcowej oceny.'));
  sideB.append(c3);
  const pW = new Plot({ xlabel: R`\lambda`, ylabel: 'w_j', xlog: true, aria: 'Wagi dwunastu cech w funkcji współczynnika regularyzacji' });
  const pE = new Plot({ xlabel: R`\lambda`, ylabel: R`\text{RMSE [kcal/min]}`, xlog: true, aria: 'Błąd na danych uczących i walidacyjnych w funkcji współczynnika regularyzacji' });
  const wCard = plotCard('Ścieżka wag <small>jedna linia to waga jednej cechy</small>', pW, legend([['line', C.ink2, 'wagi dwunastu cech'], ['dash', C.ink3, 'bieżące λ']]));
  const eCard = plotCard('Błąd przewidywania <small>kliknij, aby ustawić λ</small>', pE, legend([['line', C.ink3, 'dane uczące'], ['line', C.red, 'dane walidacyjne'], ['dash', C.ink3, 'bieżące λ'], ['dash', C.green, 'najmniejszy błąd walidacyjny']]));
  eCard.append(el('p', 'note', 'Pozioma linia kropkowana to poziom szumu pomiarowego, 1 kcal/min: mniejszego błędu na nowych danych nie osiągnie żaden model.'));
  const plotsB = el('div', 'plots'); plotsB.append(wCard, eCard);
  const statsB = Stats([['tr', 'Błąd: dane uczące', 'rmsev'], ['va', 'Błąd: dane walidacyjne', 'rmsev'], ['te', 'Błąd: dane testowe', 'rmsev'], ['nw', R`Norma wag $\lVert\mathbf{w}\rVert$`, 'norm'], ['k', R`Wskaźnik uwarunkowania $\kappa$`, 'kappa'], ['b', 'λ o najmniejszym błędzie walidacyjnym', null]]);
  const chal = Challenge('praktyka-regularyzacja', R`Laboratorium zdążyło zmierzyć tylko $20$ odcinków. Ustaw liczbę odcinków uczących na $20$ i dobierz $\lambda$ tak, aby błąd walidacyjny był najwyżej o $2\%$ większy od najmniejszego osiągalnego. Nie używaj przycisku „Ustaw najlepsze λ”.`);
  mainB.append(plotsB, statsB.el, chal.el); labB.append(sideB, mainB);
  const COLS = () => [C.green, C.red, C.black, C.ink3, C.greenD, C.ghost];
  function drawB() {
    const P = prep(T.n), cur = P.D.at(T.lam), cols = COLS();
    pW.setView(LMIN, LMAX, -3.2, 3.2);
    pW.draw = q => { q.hline(0, { color: C.line2 }); for (let j = 0; j < 12; j++) q.path(P.rows.map((r, i) => [LAMS[i], r.w[j]]), { color: cols[j % cols.length], width: 1.5, dash: j >= 6 ? [5, 3] : [] }); q.vline(T.lam, { dash: [5, 4] }); };
    pW.render();
    pE.setView(LMIN, LMAX, 0, 2.6);
    pE.draw = q => { q.hline(PM.EE12.sigma, { dash: [2, 4], color: C.ink3 }); q.vline(P.best, { dash: [5, 4], color: C.green, width: 1.6 }); q.vline(T.lam, { dash: [5, 4] });
      q.path(P.rows.map((r, i) => [LAMS[i], r.tr]), { color: C.ink3, width: 2.2 }); q.path(P.rows.map((r, i) => [LAMS[i], r.va]), { color: C.red, width: 2.6 });
      q.dots([[T.lam, cur.tr]], { color: C.ink3, r: 4.5, stroke: '#fff', lw: 1.5 }); q.dots([[T.lam, cur.va]], { color: C.red, r: 5, stroke: '#fff', lw: 1.5 }); };
    pE.render();
    const bva = P.D.at(P.best).va; chal.set(T.n === 20 && cur.va <= 1.02 * bva, `${T.n} odcinków uczących${T.n === 20 ? '' : ' (ustaw 20)'}, błąd walidacyjny ${num(cur.va, 4)} kcal/min, cel: najwyżej ${num(1.02 * prep(20).D.at(prep(20).best).va, 4)} kcal/min.`);
    statsB.set({ tr: num(cur.tr, 3) + ' kcal/min', va: num(cur.va, 3) + ' kcal/min', te: num(cur.te, 3) + ' kcal/min', nw: num(cur.norm, 3), k: num(cur.kappa, 3), b: num(P.best, 3) });
  }
  nC.onchange = v => { T.n = v; drawB(); }; l2.oninput = v => { T.lam = v; drawB(); };
  pE.pickable(x => l2.set(Math.max(LMIN, Math.min(LMAX, x))));
  root._live = () => { const w = sol(S.D, S.lam), cur = prep(T.n).D.at(T.lam); return {
    ridgelam: `dwie cechy: $\\lambda=${tn(S.lam, 3)}$; dwanaście cech: $\\lambda=${tn(T.lam, 3)}$`, wcoef: `dwie cechy: $w_1=${tn(w[0], 3)}$, $w_2=${tn(w[1], 3)}$`, wvec: `dwie cechy: $\\mathbf{w}=${tv(w, 3)}$`,
    kappa: `dwie cechy: $\\kappa=${tn(PM.kappa(S.D.ev, S.lam), 3)}$; dwanaście cech: $\\kappa=${tn(cur.kappa, 3)}$`, eigval: `dwie cechy: $\\mu_{\\min}=${tn(S.D.ev[0], 3)}$, $\\mu_{\\max}=${tn(S.D.ev[1], 3)}$`,
    norm: `dwie cechy: $\\lVert\\mathbf{w}\\rVert=${tn(M.norm(w), 3)}$; dwanaście cech: $${tn(cur.norm, 3)}$`, rmsev: `dwanaście cech: dane uczące $${tn(cur.tr, 3)}$, walidacyjne $${tn(cur.va, 3)}$, testowe $${tn(cur.te, 3)}$ kcal/min`, nsamp: `$n=${N}$ odcinków przy dwóch cechach; $n=${T.n}$ przy dwunastu` }; };

  const D0 = PM.ee2Data(M.rng(3), N), w0 = sol(D0, LMIN), w10 = sol(D0, 10), setA = l => { S.seed = 3; S.reps = null; lS.set(l, false); S.lam = l; calib(); };
  const p40 = prep(40), p20 = prep(20), p200 = prep(200), at = (P, l) => P.D.at(l);
  const missions = Missions('praktyka-regularyzacja', [
    { t: 'Długa dolina', q: R`Zacznij od najmniejszego $\lambda$. Obejrzyj mapę kosztu i odczytaj wagi. **Zastanów się:** dlaczego dolina biegnie ukośnie? Czy wagi, które daje minimum, mają sens fizyczny?`,
      acts: [['Bez kary', () => setA(LMIN)]],
      a: R`Wzdłuż doliny suma wag prawie się nie zmienia: zwiększenie $w_1$ można skompensować zmniejszeniem $w_2$, bo obie cechy rosną razem. Minimum wypada w $(${tn(w0[0], 3)},\ ${tn(w0[1], 3)})$, choć dane wygenerowano z wagami $(${PM.EE2.w[0]},\ ${PM.EE2.w[1]})$. Model przypisał niemal cały wpływ tętnu, a kadencji wagę ujemną, czyli „im szybsze kroki, tym mniejszy wydatek”. Przewidywania takiego modelu są poprawne, ale jego wag nie wolno interpretować. Wskaźnik uwarunkowania wynosi $${tn(PM.kappa(D0.ev, 0), 3)}$.` },
    { t: 'Kara zaokrągla dolinę', q: R`Zwiększaj $\lambda$ i obserwuj poziomice, gwiazdkę oraz wykres wskaźnika uwarunkowania. **Zastanów się:** dokąd przesuwa się minimum? Co stanie się z wagami dla bardzo dużego $\lambda$?`,
      acts: [[R`$\lambda=1$`, () => setA(1)], [R`$\lambda=10$`, () => setA(10)], [R`$\lambda=1000$`, () => setA(1000)]],
      a: R`Kara dodaje do kosztu „miskę” o środku w zerze. Dolina staje się krótsza i bardziej okrągła, a minimum przesuwa się po zielonej linii: najpierw w poprzek dawnej doliny, w stronę wag jednakowych, a potem prosto do zera. Dla $\lambda=10$ wagi wynoszą $(${tn(w10[0], 3)},\ ${tn(w10[1], 3)})$, a wskaźnik uwarunkowania spada do $${tn(PM.kappa(D0.ev, 10), 3)}$. Dla bardzo dużego $\lambda$ wagi znikają i model przewiduje dla każdego odcinka średni wydatek: to już niedopasowanie (underfitting).` },
    { t: 'Powtórzona kalibracja', q: R`Powtórz kalibrację ${NREP} razy, najpierw dla $\lambda=10$. Szare punkty to rozwiązania bez kary, zielone z karą. **Zastanów się:** która chmura jest bardziej rozrzucona? Czy zielona chmura leży wokół prawdziwych wag?`,
      acts: [[R`$\lambda=10$, ${NREP} powtórzeń`, () => { setA(10); repeat(); }], [R`$\lambda=100$, ${NREP} powtórzeń`, () => { setA(100); repeat(); }]],
      a: R`Bez kary wyniki układają się w długi pas wzdłuż doliny: każda kalibracja daje inne wagi, często z ujemną wagą jednej cechy. Z karą chmura jest kilkukrotnie ciaśniejsza, ale jej środek nie leży dokładnie w prawdziwych wagach, tylko jest przesunięty w stronę zera, tym bardziej, im większe $\lambda$. To cena regularyzacji: mniejszy rozrzut (wariancja) w zamian za systematyczne przesunięcie (obciążenie, bias). Dobre $\lambda$ to takie, przy którym suma obu błędów jest najmniejsza.` },
    { t: 'Dwanaście cech i krzywa w kształcie litery U', q: R`W drugim eksperymencie zegarek dostarcza dwunastu cech, z których wiele mierzy prawie to samo, a odcinków uczących jest $40$. Przesuwaj $\lambda$ od najmniejszej do największej wartości. **Zastanów się:** dlaczego błąd na danych uczących stale rośnie, a błąd walidacyjny najpierw maleje, a potem rośnie?`,
      acts: [['Bez kary', () => { nC.set(40); l2.set(LMIN); }], ['Najmniejszy błąd walidacyjny', () => { nC.set(40); l2.set(p40.best); }], ['Bardzo silna kara', () => { nC.set(40); l2.set(LMAX); }]],
      a: R`Kara zawsze pogarsza dopasowanie do danych uczących, bo odciąga wagi od ich minimum. Bez kary model wykorzystuje swobodę dwunastu wag, aby dopasować się także do szumu: błąd uczący wynosi $${tn(at(p40, LMIN).tr, 3)}$, czyli mniej niż poziom szumu, a walidacyjny aż $${tn(at(p40, LMIN).va, 3)}$ kcal/min. To nadmierne dopasowanie (overfitting). Dla $\lambda\approx${tn(p40.best, 2)}$ błąd walidacyjny spada do $${tn(at(p40, p40.best).va, 3)}$ kcal/min, a wagi maleją z normy $${tn(at(p40, LMIN).norm, 3)}$ do $${tn(at(p40, p40.best).norm, 3)}$. Dalsze zwiększanie kary tłumi prawdziwe zależności i oba błędy rosną. Wybrany model sprawdza się na końcu jeden raz na danych testowych: tutaj $${tn(at(p40, p40.best).te, 3)}$ kcal/min. Danych testowych nie wolno używać do wyboru $\lambda$, bo ocena przestałaby być uczciwa.` },
    { t: 'Dane zamiast kary', q: R`Zmieniaj liczbę odcinków uczących i za każdym razem porównaj błąd walidacyjny bez kary z najmniejszym osiągalnym. **Zastanów się:** kiedy regularyzacja pomaga najbardziej?`,
      acts: [['20 odcinków', () => { nC.set(20); l2.set(LMIN); }], ['40 odcinków', () => { nC.set(40); l2.set(LMIN); }], ['200 odcinków', () => { nC.set(200); l2.set(LMIN); }]],
      a: R`Dla $20$ odcinków kara obniża błąd walidacyjny z $${tn(at(p20, LMIN).va, 3)}$ do $${tn(at(p20, p20.best).va, 3)}$ kcal/min, dla $40$ z $${tn(at(p40, LMIN).va, 3)}$ do $${tn(at(p40, p40.best).va, 3)}$, a dla $200$ tylko z $${tn(at(p200, LMIN).va, 3)}$ do $${tn(at(p200, p200.best).va, 3)}$. Regularyzacja jest najbardziej potrzebna, gdy danych jest mało w stosunku do liczby parametrów. Więcej danych leczy nadmierne dopasowanie skuteczniej niż jakakolwiek kara, ale w badaniach biomedycznych każdy pomiar odniesienia jest kosztowny, więc zwykle ma się jedno i drugie: mało danych i regularyzację.` },
  ]);
  const next = el('div', '', box('nb', 'To samo w sieciach neuronowych', R`Kara $L_2$ dodana do funkcji kosztu działa tak samo w każdym modelu. W uczeniu sieci neuronowych nazywa się ją zanikiem wag (weight decay), a $\lambda$ wybiera się w ten sam sposób: na danych walidacyjnych. Ta sama kara wróci w części 5, w klasyfikatorze uczonym na prawdziwych danych.`));
  root.append(story, el('h3', 'h-sec', 'Eksperyment 1: dwie cechy i mapa kosztu'), labA, el('h3', 'h-sec', 'Eksperyment 2: dwanaście cech i wybór λ'), labB, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  calib(); drawB();
  return { el: root };
}
