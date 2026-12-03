/* =====================================================================
   Page "Optymalizacja w praktyce" (#praktyka, #praktyka-<part>): what comes after writing one's own optimisers.
   An introduction (practice_intro.js), five parts, each with a story, an experiment and missions, and a closing set of questions:
     1 niepewnosc     ready-made solvers and the uncertainty of fitted parameters   (practice_fit.js)
     2 regularyzacja  ridge regression: collinear features, conditioning, validation (practice_ridge.js)
     3 porcje         mini-batch SGD by epochs: batch, epoch, shuffling            (practice_sgd.js)
     4 minima         local and global minima, multi-start, box bounds              (practice2.js)
     5 klasyfikator   decision threshold, confusion matrix, ROC and AUC             (practice2.js)
   Parts 1-3 use one measured data set (graded exercise tests, practice_data.js), parts 4-5 the smartwatch data.
   This file holds the glossary entries, the symbol tagging, the questions and shared helpers.
   Numerics: practice_math.js. Links between topics and the map page: practice_map.js.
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
  'pr-intro': { lambda: 'ridgelam', ndim: 'nsamp', wgt: 'wcoef', mcurv: 'nstart', prob: 'phit', time: 'tsec' },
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

/* ---------- parts of the page (main.js builds the contents, the top bar and the routes from this list) ----------
   n: number of the part (the introduction and the questions have none); icon: drawing on the contents page */
const PR_AX = '<path d="M10 62 H112 M14 66 V8"/>';
const PRACTICE = { id: 'praktyka', title: 'Optymalizacja w praktyce', tag: 'Laboratorium 8',
  lead: 'Własny optymalizator to dopiero początek. Pięć zagadnień, które decydują o tym, czy dopasowany model nadaje się do użytku, pokazanych na danych zmierzonych: teście wysiłkowym sportowców i sygnale z zegarka.',
  parts: [
    { id: 'wprowadzenie', tab: 'Wprowadzenie', title: 'Model jest dopasowany. Co dalej?', make: () => PrIntro(),
      menu: 'Jedna historia, która łączy pięć tematów tego laboratorium ze sobą i z metodami z Laboratorium 7. Do tego eksperyment: jedna dolina kosztu i jej trzy skutki.',
      icon: '<path d="M60 16 L24 54 M60 16 L60 54 M60 16 L96 54"/><path class="a" d="M24 54 H96"/><circle class="p" cx="60" cy="16" r="4.5"/><circle class="p" cx="24" cy="54" r="3.5"/><circle class="p" cx="60" cy="54" r="3.5"/><circle class="p" cx="96" cy="54" r="3.5"/>' },
    { id: 'niepewnosc', n: 1, tab: 'Niepewność', title: 'Na ile można ufać dopasowanym parametrom?', make: () => PrFit(),
      menu: 'Tętno po teście wysiłkowym, prawdziwe zapisy. Gotowe funkcje dopasowujące i to, czego własny optymalizator nie podaje: niepewność każdego parametru.',
      icon: PR_AX + '<ellipse cx="62" cy="34" rx="42" ry="15" transform="rotate(-24 62 34)"/><ellipse class="a" cx="62" cy="34" rx="22" ry="8" transform="rotate(-24 62 34)"/><circle class="p" cx="62" cy="34" r="3.5"/>' },
    { id: 'regularyzacja', n: 2, tab: 'Regularyzacja', title: 'Co zrobić, gdy cechy mierzą prawie to samo?', make: () => PrRidge(),
      menu: 'Pobór tlenu szacowany z tętna i mocy: współliniowe cechy, długa dolina kosztu i wagi bez znaczenia. Kara za duże wagi i wybór jej siły na innych osobach.',
      icon: PR_AX + '<ellipse cx="66" cy="32" rx="46" ry="7" transform="rotate(-38 66 32)"/><ellipse cx="66" cy="32" rx="30" ry="3.5" transform="rotate(-38 66 32)"/><path class="a" d="M88 15 C70 22 52 34 24 54"/><path d="M19 49 L29 59 M29 49 L19 59"/><circle class="p" cx="88" cy="15" r="3.5"/>' },
    { id: 'porcje', n: 3, tab: 'Porcje danych', title: 'Jak uczyć model, gdy danych jest dużo?', make: () => PrSgd(),
      menu: 'Stochastyczny spadek gradientu na 9550 prawdziwych pomiarach: porcja, epoka i tasowanie. Co się dzieje, gdy dane zostają w kolejności badania.',
      icon: PR_AX + '<path d="M18 12 C30 44 58 54 110 56"/><path class="a" d="M18 12 L25 30 L31 24 L38 40 L46 35 L54 47 L62 43 L72 52 L82 49 L94 56 L108 54"/><circle class="p" cx="108" cy="54" r="3.5"/>' },
    { id: 'minima', n: 4, tab: 'Wiele minimów', title: 'Skąd wiadomo, że to najgłębsza dolina?', make: () => PrMulti(),
      menu: 'Kadencja biegu wyznaczana z prawdziwego sygnału zegarka: funkcja kosztu o wielu dolinach, optymalizator lokalny i strategia wielu startów.',
      icon: PR_AX + '<path class="a" d="M16 18 C22 50 28 50 34 30 C39 14 45 40 52 40 C59 40 60 16 68 24 C76 32 78 60 86 60 C94 60 94 26 101 22 C105 20 108 30 111 34"/><circle class="p" cx="86" cy="60" r="3.5"/>' },
    { id: 'klasyfikator', n: 5, tab: 'Klasyfikator', title: 'Jak ocenić klasyfikator?', make: () => PrClf(),
      menu: 'Próg decyzji, fałszywe alarmy i przeoczenia, macierz pomyłek, krzywa ROC i pole AUC. Do tego funkcja logistyczna odporna na przepełnienie.',
      icon: PR_AX + '<path d="M14 62 L110 10"/><path class="a" d="M14 62 C15 26 34 13 110 10"/><circle class="p" cx="31" cy="24" r="3.5"/>' },
    { id: 'pytania', tab: 'Sprawdź się', title: 'Sprawdź się', make: () => { const q = QuizPage('praktyka'); q.el.dataset.ctx = 'pr-quiz'; return q; },
      menu: 'Jedenaście pytań z natychmiastową odpowiedzią, obejmujących wszystkie pięć części.' },
  ] };
const prPart = id => PRACTICE.parts.find(q => q.id === id);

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
