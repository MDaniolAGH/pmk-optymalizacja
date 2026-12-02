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

Strona „Optymalizacja w praktyce” (`#praktyka`) w pięciu częściach, każda z opisem sytuacji, eksperymentem,
wyzwaniem sprawdzanym na bieżąco i misjami: niepewność dopasowanych parametrów (macierz kowariancji), regularyzacja
grzbietowa i wybór jej siły na danych walidacyjnych, stochastyczny spadek gradientu na porcjach danych (porcja, epoka,
tasowanie), minima lokalne i strategia wielu startów oraz ocena klasyfikatora (próg decyzji, macierz pomyłek, krzywa ROC,
pole AUC). Zamyka ją jedenaście pytań kontrolnych.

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
| `src/practice.js`, `src/practice2.js` | strona „Optymalizacja w praktyce”: części, pytania i hasła słownika |
| `src/extras.js` | pytania „Sprawdź się”, strony „Porównaj metody” i „Znajdź błąd” |
| `src/main.js` | strona główna i nawigacja |
| `src/style.css` | wygląd |

## Dane i biblioteki

- Dane z akcelerometru zegarka (strona o uczeniu maszynowym): Weiss, G. (2019). *WISDM Smartphone and Smartwatch Activity and Biometrics Dataset*. UCI Machine Learning Repository. https://doi.org/10.24432/C5HK59. Licencja CC BY 4.0. W repozytorium znajdują się cechy obliczone z surowych zapisów (odchylenie standardowe, rozstęp, częstotliwość dominująca i średnia modułu przyspieszenia w oknach 5 s; marsz i trucht, po 9 okien na osobę i czynność) oraz cztery 20-sekundowe fragmenty surowego sygnału dwóch osób, bez identyfikatorów osób.
- Dane we wstępie (powrót tętna po biegu) są syntetyczne. Syntetyczne są też dane w częściach 1–3 strony „Optymalizacja w praktyce” (tętno po biegu, wydatek energetyczny); części 4 i 5 korzystają z danych WISDM opisanych wyżej.
- Dane teofiliny: zbiór `Theoph` (Boeckmann, Sheiner, Beal), rozpowszechniany z językiem R, domena publiczna.
- [KaTeX](https://katex.org) 0.16.11, licencja MIT.
- Fonty Source Serif 4 i Source Sans 3, licencja SIL Open Font License 1.1.
