# PMK | Optymalizacja

Interaktywne środowisko do samodzielnej nauki metod minimalizacji funkcji kosztu.
Materiały do przedmiotu **Podstawy Metod Komputerowych w Obliczeniach Inżynierskich** (AGH).

**Strona:** https://mdaniolagh.github.io/pmk-optymalizacja/

## Zawartość

Wstęp „Zanim zaczniesz” (przykład z życia: dopasowanie krzywej powrotu tętna po biegu, dane syntetyczne)
oraz siedem tematów, każdy w trzech częściach: „Krok po kroku” (jedna iteracja algorytmu rozpisana
na liczbach), „Eksperymentuj” (interaktywne eksperymenty z misjami) oraz „Sprawdź się” (kilka pytań
z natychmiastową odpowiedzią).

1. Gradient numeryczny (różnice skończone)
2. Metoda spadku gradientu
3. Metoda z momentem
4. Poszukiwanie w kierunku i warunek Armijo
5. Metoda Newtona
6. Metoda Gaussa–Newtona
7. Farmakokinetyka teofiliny (studium przypadku)

Cztery strony zamykające: „Porównaj metody” (cztery metody na jednej funkcji), „Jak zapisać algorytm
w Pythonie?” (spadek gradientu od opisu do programu, wykonanie wiersz po wierszu), „Znajdź błąd”
(rozpoznawanie typowych błędów implementacji po kształcie trajektorii) oraz „Jak zegarek uczy się
odróżniać marsz od biegu?” (regresja logistyczna i stochastyczny spadek gradientu na prawdziwych danych).

Spis treści dzieli materiał na dwa laboratoria: Laboratorium 7 (wstęp, tematy 1–7 i cztery strony zamykające)
oraz Laboratorium 8 (strona „Optymalizacja w praktyce”). Górny pasek zawiera przełącznik laboratoriów i wyświetla tematy
bieżącego laboratorium; adresy `#lab7` i `#lab8` prowadzą bezpośrednio do odpowiedniej sekcji spisu treści.

Oznaczenia i terminologia w Laboratorium 8 są zgodne z notatnikami kursu do tego laboratorium: regularyzacja
grzbietowa jako `J(x) = ‖Ax − b‖² + λ‖x‖²` z układem `(AᵀA + λI)x = Aᵀb`, funkcja straty `𝓛(w)`, paczka `𝓑` i reguła
`w_{k+1} = w_k − α∇𝓛_𝓑(w_k)`, oszacowane parametry `θ̂` (`popt`), macierz kowariancji `Σ` (`pcov`), `z = wᵀx`, `p̂ = σ(z)`;
oraz pojęcia: mini-paczka, współczynnik uwarunkowania, dokładność, zbiór treningowy, ograniczenia pudełkowe. Zestawienie
oznaczeń znajduje się w komentarzu na początku `src/practice.js`.

Laboratorium 8 otwiera wprowadzenie (`#praktyka`): przegląd pięciu zagadnień łączących części tego laboratorium ze sobą
i z metodami z Laboratorium 7, eksperyment poświęcony kształtowi doliny funkcji kosztu i jego trzem konsekwencjom (liczba kroków
spadku gradientu, niepewność współczynników i działanie regularyzacji) oraz zestawienie pięciu wspólnych idei.

Strona „Optymalizacja w praktyce” (`#praktyka-<część>`) składa się z pięciu części, z których każda zawiera opis problemu,
eksperyment, wyzwanie sprawdzane na bieżąco oraz misje: niepewność dopasowanych parametrów (macierz kowariancji), regularyzacja
grzbietowa i dobór siły kary na zbiorze walidacyjnym, stochastyczny spadek gradientu na mini-paczkach (paczka, epoka,
tasowanie), minima lokalne i strategia wielu startów oraz ocena klasyfikatora (próg decyzji, macierz pomyłek, krzywa ROC,
pole AUC). Części 1–3 korzystają ze zbioru danych pomiarowych z testów wysiłkowych sportowców, a części 4–5 — z danych
z akcelerometru zegarka. Całość zamyka jedenaście pytań kontrolnych.

Strona „Mapa powiązań” (`#mapa`) przedstawia na jednym schemacie, jak kolejne tematy opierają się na poprzednich; każde
połączenie opisuje wspólną ideę. Te same powiązania są wypisane na początku każdej części strony „Optymalizacja w praktyce”.

Każdy symbol na stronie można kliknąć, aby zobaczyć objaśnienie: co oznacza, jak się go oblicza,
dlaczego jest ważny i jaką ma w danej chwili wartość. Postęp nauki jest zapisywany wyłącznie
w przeglądarce użytkownika (`localStorage`); strona niczego nie wysyła.

## Budowanie

Strona to jeden samodzielny plik `index.html`, który działa także bez połączenia z internetem.
Powstaje z plików w katalogu `src/`:

```sh
npm install      # KaTeX i fonty (wersje przypięte w package.json)
npm test         # testy obliczeń numerycznych
npm run build    # składa index.html
```

| Plik | Zawartość |
|---|---|
| `src/math.js` | obliczenia numeryczne (bez interfejsu) |
| `src/core.js` | wykresy, kontrolki, odtwarzacz „krok po kroku” |
| `src/plot3d.js` | widok 3D powierzchni funkcji (własny rzut na canvasie, bez bibliotek) |
| `src/gloss.js` | słownik symboli i okno objaśnień |
| `src/t1_…` – `src/t7_…` | treść i eksperymenty poszczególnych tematów |
| `src/code.js` | strona „Jak zapisać algorytm w Pythonie?”: spadek gradientu od opisu do programu |
| `src/intro.js` | wstęp „Zanim zaczniesz”: jak szybko tętno wraca do normy po biegu |
| `src/ml.js`, `src/ml_data.js` | strona o uczeniu maszynowym i jej dane (cechy obliczone ze zbioru WISDM) |
| `src/practice_math.js` | obliczenia strony „Optymalizacja w praktyce” (bez interfejsu) |
| `src/practice.js` | strona „Optymalizacja w praktyce”: lista części, pytania, hasła słownika |
| `src/practice_fit.js`, `src/practice_ridge.js`, `src/practice_sgd.js`, `src/practice2.js` | części 1, 2, 3 oraz 4–5 tej strony |
| `src/practice_map.js` | powiązania między tematami i strona „Mapa powiązań” |
| `src/practice_intro.js` | wprowadzenie do Laboratorium 8: pięć zagadnień i eksperyment z kształtem doliny |
| `src/practice_data.js`, `tools/make_practice_data.py` | dane testu wysiłkowego i skrypt, który je przygotował |
| `src/extras.js` | pytania „Sprawdź się”, strony „Porównaj metody” i „Znajdź błąd” |
| `src/main.js` | strona główna i nawigacja |
| `src/style.css` | wygląd |

## Dane i biblioteki

- Dane z akcelerometru zegarka (strona o uczeniu maszynowym): Weiss, G. (2019). *WISDM Smartphone and Smartwatch Activity and Biometrics Dataset*. UCI Machine Learning Repository. https://doi.org/10.24432/C5HK59. Licencja CC BY 4.0. W repozytorium znajdują się cechy obliczone z surowych zapisów (odchylenie standardowe, rozstęp, częstotliwość dominująca i średnia modułu przyspieszenia w oknach 5 s; marsz i trucht, po 9 okien na osobę i czynność) oraz cztery 20-sekundowe fragmenty surowego sygnału dwóch osób, bez identyfikatorów osób.
- Dane testu wysiłkowego (części 1–3 strony „Optymalizacja w praktyce”): Chabert, C., Mongin, D., Hermand, E., Collado, A., & Hue, O. (2022). *Cardiorespiratory measurement from graded cycloergometer exercise testing* (version 1.0.0). PhysioNet. https://doi.org/10.13026/2qs3-kh43. Licencja Open Data Commons Attribution License (ODC-By) v1.0. W repozytorium znajduje się wersja przeliczona (`src/practice_data.js`): faza obciążenia wszystkich 18 testów po jednym wierszu na oddech (czas, tętno, moc, pobór tlenu), tętno po zakończeniu wysiłku dla sześciu osób oraz masa ciała i wzrost; pominięto uderzenia serca o brakującym lub błędnym odstępie R-R. Sposób przeliczenia opisuje `tools/make_practice_data.py`.
- Dane we wstępie (powrót tętna po biegu) są syntetyczne, podobnie jak zapis „symulacja” w części 1 strony „Optymalizacja w praktyce”. Części 4 i 5 tej strony korzystają z danych WISDM opisanych wyżej.
- Dane teofiliny: zbiór `Theoph` (Boeckmann, Sheiner, Beal), rozpowszechniany z językiem R, domena publiczna.
- [KaTeX](https://katex.org) 0.16.11, licencja MIT.
- Fonty Source Serif 4 i Source Sans 3, licencja SIL Open Font License 1.1.
