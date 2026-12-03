/* =====================================================================
   Page "Optymalizacja w praktyce", parts 4-5 on the smartwatch data (see practice.js for the overview).
   ===================================================================== */

/* =====================================================================
   Part 4: many minima and multi-start (real smartwatch signal)
   ===================================================================== */
function PrMulti() {
  const DEMO = WISDM.demo, mag = r => Math.hypot(r[1], r[2], r[3]), CACHE = {};
  const prob = (who, act, T) => { const key = `${who}|${act}|${T}`; if (!CACHE[key]) { const w = DEMO[who][act].filter(r => r[0] < T), t = w.map(r => r[0]), y = w.map(mag); CACHE[key] = Object.assign(PM.freqProblem(t, y), { t, y, ymax: Math.max(...y) }); } return CACHE[key]; };
  const S = { who: 0, act: 'jog', T: 5, m: 1, seed: 1, starts: [1.6], manual: true };
  let P = prob(S.who, S.act, S.T), RES = null;
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-multi';
  prHead(root, 4, prPart('minima').title); prLinks(root, 'minima');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zegarek ma wyznaczyć kadencję biegu, czyli częstotliwość, z jaką powtarza się wstrząs przy każdym kroku. Do kilku sekund sygnału akcelerometru dopasowujemy sinusoidę

$$\hat{y}(t)=c+a\cos(2\pi x t)+b\sin(2\pi x t)$$

Niewiadomą jest częstotliwość $x$ w hercach. Dla ustalonego $x$ model zależy od $a$, $b$ i $c$ liniowo, więc ich najlepsze wartości wynikają wprost z układu równań normalnych. Koszt zależy wtedy już tylko od $x$: $f(x)=\frac{1}{n}\sum_i r_i^2$.

**Trudność.** Funkcja $f(x)$ nie jest wypukła (non-convex): ma wiele dolin. Sinusoida o nieco innej częstotliwości też trafia w część wstrząsów, więc także jej odpowiada dolina, tylko płytsza. Optymalizator lokalny schodzi do dna tej doliny, w której zaczął. Zwraca minimum lokalne (local minimum), które nie musi być minimum globalnym (global minimum), a sam optymalizator nie ma sposobu, by to stwierdzić.

**Rozwiązanie.** Strategia wielu startów (multi-start): losujemy $m$ punktów startowych $x_0^{(1)},\dots,x_0^{(m)}$ w dozwolonym zakresie, z każdego uruchamiamy optymalizator lokalny i wybieramy wynik o najmniejszym koszcie, oznaczany $x^{\star}$. Jeśli jeden losowy start trafia do właściwej doliny z prawdopodobieństwem $p$, to przynajmniej jeden z $m$ startów trafia tam z prawdopodobieństwem $1-(1-p)^m$.

**Zakres poszukiwań.** Częstotliwość ograniczamy do przedziału od $0.5$ do $5$ Hz. To ograniczenia pudełkowe (<code>bounds</code>): najprostszy rodzaj ograniczeń, w którym każdy parametr musi mieścić się w zadanym przedziale.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: rzeczywisty zapis z zegarka</h3>
      <dl class="kvs"><div class="kv"><dt>Czujnik</dt><dd>akcelerometr, 20 Hz</dd></div><div class="kv"><dt>Sygnał</dt><dd>moduł przyspieszenia [g]</dd></div><div class="kv"><dt>Okno</dt><dd>3, 5 albo 10 sekund</dd></div></dl>
      <p class="note">Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. UCI Machine Learning Repository. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0. To te same zapisy, które pokazuje strona o uczeniu maszynowym.</p>
      <p class="note"><strong>Optymalizator lokalny na tej stronie</strong> schodzi z punktu startowego w dół, aż do dna doliny, i zatrzymuje się na granicy zakresu, jeśli dolina tam się kończy. Gotowe funkcje biblioteczne działają podobnie, choć dłuższym krokiem potrafią czasem przeskoczyć do sąsiedniej doliny.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const who = Chips({ label: 'Osoba', aria: 'osoba', value: 0, options: DEMO.map((d, i) => ({ v: i, label: d.name.replace(/ \(.*/, '') })) });
  const act = Chips({ label: 'Czynność', aria: 'czynność', value: 'jog', options: [{ v: 'jog', label: 'bieg' }, { v: 'walk', label: 'marsz' }] });
  const win = Chips({ label: 'Długość okna', aria: 'długość okna', value: 5, options: [{ v: 3, label: '3 s' }, { v: 5, label: '5 s' }, { v: 10, label: '10 s' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Sygnał</h3>'; c1.append(who.el, act.el, win.el);
  const mS = Slider({ label: R`Liczba startów $m$`, aria: 'liczba startów', min: 1, max: 60, step: 1, value: 1 });
  const bDraw = Btn('Losuj starty', 'pri', () => { S.seed++; random(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Punkty startowe</h3>'; c2.append(mS.el, bDraw);
  c2.append(el('small', 'fix3', 'Pojedynczy punkt startowy można też wskazać kliknięciem na wykresie kosztu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pF = new Plot({ ratio: '1 / 0.5', xlabel: R`x\ [\text{Hz}]`, ylabel: 'f(x)', aria: 'Koszt dopasowania sinusoidy w funkcji jej częstotliwości, z punktami startowymi i znalezionymi minimami' });
  const pS = new Plot({ ratio: '1 / 0.3', xlabel: R`t\ [\text{s}]`, ylabel: R`\lVert\mathbf{a}\rVert\ \text{[g]}`, aria: 'Sygnał akcelerometru i sinusoida o najlepszej znalezionej częstotliwości' });
  const fCard = plotCard('Koszt w funkcji częstotliwości <small>kliknij, aby wybrać punkt startowy</small>', pF,
    legend([['line', C.black, R`koszt $f(x)$`], ['ring', C.ink2, 'punkty startowe'], ['dot', C.red, 'znalezione minima lokalne'], ['star', C.green, 'najlepszy wynik'], ['sq', C.greenT2, 'dolina minimum globalnego']]));
  fCard.append(el('p', 'note', 'Liczba pod minimum podaje, ile przebiegów się w nim zakończyło. Oś pionowa nie zaczyna się od zera, aby płytkie doliny były widoczne. Zielone tło to basen przyciągania minimum globalnego: tylko start z tego zakresu daje właściwy wynik.'));
  const sCard = plotCard('Sygnał i dopasowana sinusoida', pS, legend([['line', C.black, 'moduł przyspieszenia'], ['line', C.green, 'sinusoida o najlepszej znalezionej częstotliwości']]));
  const stats = Stats([['x', R`Najlepszy wynik $x^{\star}$`, 'xstar'], ['c', 'W przeliczeniu na minutę', null], ['f', R`Koszt $f(x^{\star})$`, 'f'], ['g', 'Czy to minimum globalne', null], ['d', 'Różne znalezione minima', null], ['p', R`Prawdopodobieństwo sukcesu: 1 start | $m$ startów`, 'phit']]);
  const chal = Challenge('praktyka-minima', R`Ustaw najmniejszą liczbę startów $m$, przy której prawdopodobieństwo znalezienia minimum globalnego wynosi co najmniej $95\%$. Skorzystaj ze wzoru $1-(1-p)^m$ i z prawdopodobieństwa $p$ dla jednego startu, podanego pod wykresami.`);
  main.append(status, fCard, sCard, stats.el, chal.el); lab.append(side, main);

  function random() { const g = M.rng(900 + S.seed); S.starts = Array.from({ length: S.m }, () => P.lo + (P.hi - P.lo) * g.u()); S.manual = false; draw(); }
  function draw() {
    const runs = S.starts.map(x0 => ({ x0, f0: P.cost(x0), m: P.local(x0) })), found = new Map();
    for (const r of runs) found.set(r.m, (found.get(r.m) || 0) + 1);
    const best = [...found.keys()].reduce((a, b) => (b.f < a.f ? b : a)), glob = best === P.best, top = Math.max(...P.fs) * 1.1, bot = Math.max(0, P.best.f - 0.14 * (top - P.best.f));
    RES = { best, glob, n: found.size };
    pF.setView(P.lo, P.hi, bot, top);
    pF.draw = q => {
      const c = q.c; c.fillStyle = C.greenT2; c.globalAlpha = 0.6; c.fillRect(q.X(P.best.lo), q.Y(top), q.X(P.best.hi) - q.X(P.best.lo), q.Y(bot) - q.Y(top)); c.globalAlpha = 1;
      q.path(P.xs.map((x, i) => [x, P.fs[i]]), { color: C.black, width: 1.8 });
      for (const r of runs) { const ok = r.m === P.best; q.arrow(r.x0, r.f0, r.m.x, r.m.f, { color: ok ? C.green : C.red, width: 1.3, alpha: runs.length > 12 ? 0.45 : 0.8, head: 7 }); }
      q.dots(runs.map(r => [r.x0, r.f0]), { fill: '#fff', stroke: C.ink2, color: C.ink2, r: 4, lw: 1.6 });
      for (const [m, k] of found) { if (m !== best) q.dots([[m.x, m.f]], { color: C.red, r: 4.5, stroke: '#fff', lw: 1.2 }); if (runs.length > 1) q.label(m.x, m.f, [[String(k), 'b']], { align: 'center', dy: 15, size: 14, color: m === P.best ? C.greenD : C.red }); }
      q.star(best.x, best.f, { color: glob ? C.green : C.red, r: 8 });
    };
    pF.render();
    const cf = P.fit(best.x);
    pS.setView(0, S.T, 0, Math.ceil(P.ymax * 2.2) / 2);
    pS.draw = q => { q.path(P.t.map((t, i) => [t, P.y[i]]), { color: C.black, width: 1.3 }); q.fn(t => cf[0] + cf[1] * Math.cos(2 * Math.PI * best.x * t) + cf[2] * Math.sin(2 * Math.PI * best.x * t), { color: glob ? C.green : C.red, width: 2.4, n: 400 }); };
    pS.render();
    const p = P.best.share, pm = 1 - (1 - p) ** S.starts.length;
    stats.set({ x: num(best.x, 3) + ' Hz', c: num(60 * best.x, 3) + ' cykli/min', f: num(best.f, 3), g: glob ? { t: 'tak', c: 'good' } : { t: 'nie, lokalne', c: 'bad' }, d: `${found.size} z ${P.mins.length}`, p: `${pct(p)} | ${pct(pm)}` });
    const mm = S.starts.length, before = 1 - (1 - p) ** (mm - 1);
    chal.set(pm >= 0.95 && before < 0.95, `${plN(mm, 'start', 'starty', 'startów')}, prawdopodobieństwo sukcesu ${pct(pm)}${pm >= 0.95 && before >= 0.95 ? ': wystarcza, ale ten sam cel osiąga mniejsza liczba startów' : ''}.`);
    status.className = 'status';
    status.textContent = runs.length === 1 ? `Start z ${num(runs[0].x0, 3)} Hz: optymalizator zszedł do ${num(best.x, 3)} Hz. ${glob ? 'To minimum globalne.' : 'To minimum lokalne: sinusoida o tej częstotliwości słabo pasuje do sygnału, ale optymalizator tego nie wie.'}`
      : `Liczba startów: ${runs.length}. Liczba różnych minimów, do których doprowadziły: ${found.size}. Najlepsze z nich ${glob ? 'jest minimum globalnym' : 'nie jest minimum globalnym: żaden start nie trafił do zielonego zakresu'}.`;
  }
  const change = () => { P = prob(S.who, S.act, S.T); if (S.manual) draw(); else random(); };
  who.onchange = v => { S.who = v; change(); }; act.onchange = v => { S.act = v; change(); }; win.onchange = v => { S.T = v; change(); };
  mS.oninput = v => { S.m = v; random(); };
  pF.pickable(x => { S.starts = [Math.max(P.lo, Math.min(P.hi, x))]; S.manual = true; S.m = 1; mS.set(1, false); draw(); });
  root._live = () => ({ freqx: `najlepszy znaleziony wynik: $x=${tn(RES.best.x, 4)}$ Hz`, xstar: `najlepszy znaleziony wynik: $${tn(RES.best.x, 4)}$ Hz; minimum globalne: $${tn(P.best.x, 4)}$ Hz`, f: `w najlepszym znalezionym punkcie: $${tn(RES.best.f, 3)}$; w minimum globalnym: $${tn(P.best.f, 3)}$`,
    nstart: `$m=${S.starts.length}$`, phit: `$p=${tn(P.best.share, 3)}$; dla $m=${S.starts.length}$: $1-(1-p)^m=${tn(1 - (1 - P.best.share) ** S.starts.length, 3)}$`, nmeas: `$n=${P.n}$ próbek w oknie`, twin: `okno ma ${S.T} s`,
    amp: (() => { const c = P.fit(RES.best.x); return `dla najlepszej znalezionej częstotliwości: $c=${tn(c[0], 3)}$, $a=${tn(c[1], 3)}$, $b=${tn(c[2], 3)}$`; })() });

  const setSig = (w, a, T) => { who.set(w, false); act.set(a, false); win.set(T, false); S.who = w; S.act = a; S.T = T; P = prob(w, a, T); };
  const one = x0 => { S.starts = [x0]; S.manual = true; S.m = 1; mS.set(1, false); draw(); }, many = m => { S.m = m; mS.set(m, false); S.seed++; random(); };
  const J5 = prob(0, 'jog', 5), J3 = prob(0, 'jog', 3), J10 = prob(0, 'jog', 10), W5 = prob(0, 'walk', 5), need = p => Math.ceil(Math.log(0.1) / Math.log(1 - p)), pm = (p, m) => pct(1 - (1 - p) ** m);
  const w2 = [...W5.mins].sort((a, b) => a.f - b.f)[1];
  const missions = Missions('praktyka-minima', [
    { t: 'Jeden start, różne wyniki', q: R`Wybierz bieg osoby A i okno 5 s. Klikaj w różnych miejscach wykresu kosztu albo użyj przycisków. **Zastanów się:** po czym optymalizator mógłby poznać, że utknął w minimum lokalnym? Jak wygląda wtedy dopasowana sinusoida?`,
      acts: [['Start z 1.6 Hz', () => { setSig(0, 'jog', 5); one(1.6); }], ['Start z 2.6 Hz', () => { setSig(0, 'jog', 5); one(2.6); }], ['Start z 4.0 Hz', () => { setSig(0, 'jog', 5); one(4.0); }]],
      a: R`Po niczym. Na dnie każdej doliny pochodna jest równa zeru i każdy krok w bok zwiększa koszt, więc z punktu widzenia metody lokalnej zadanie jest rozwiązane. Różnicę widać dopiero po porównaniu wyników: minimum globalne leży przy $${tn(J5.best.x, 3)}$ Hz i ma koszt $${tn(J5.best.f, 3)}$, a minima lokalne mają koszt około dwukrotnie większy. Sinusoida z minimum lokalnego jest prawie płaska albo rozmija się ze wstrząsami sygnału. Funkcja ma tu ${plN(J5.mins.length, 'minimum', 'minima', 'minimów')}, a wynik zależy wyłącznie od tego, gdzie zaczęto.` },
    { t: 'Ile startów potrzeba', q: R`Ustaw kilka startów i losuj je wielokrotnie, a potem zwiększ ich liczbę. **Zastanów się:** jak często $5$ startów znajduje minimum globalne? Ilu startów potrzeba, aby udawało się to w dziewięciu próbach na dziesięć?`,
      acts: [['5 startów', () => { setSig(0, 'jog', 5); many(5); }], ['25 startów', () => { setSig(0, 'jog', 5); many(25); }], ['60 startów', () => { setSig(0, 'jog', 5); many(60); }]],
      a: R`Dolina minimum globalnego zajmuje $${pct(J5.best.share)}$ zakresu poszukiwań, więc tyle wynosi prawdopodobieństwo sukcesu jednego startu. Dla $5$ startów jest to $${pm(J5.best.share, 5)}$, dla $25$ już $${pm(J5.best.share, 25)}$, a dla $60$ aż $${pm(J5.best.share, 60)}$. Do osiągnięcia poziomu $90\%$ potrzeba co najmniej ${need(J5.best.share)} startów. Każdy start to jedna pełna optymalizacja, więc pewność kosztuje. W rzeczywistym zadaniu szerokości doliny nie znamy, dlatego liczbę startów dobiera się z zapasem i sprawdza, czy najlepszy wynik powtarza się w kilku z nich.` },
    { t: 'Dłuższe okno, węższe doliny', q: R`Zmieniaj długość okna przy tej samej liczbie startów. **Zastanów się:** więcej danych powinno ułatwiać zadanie. Czy ułatwia je także optymalizatorowi?`,
      acts: [['Okno 3 s, 25 startów', () => { setSig(0, 'jog', 3); many(25); }], ['Okno 10 s, 25 startów', () => { setSig(0, 'jog', 10); many(25); }]],
      a: R`Dłuższe okno wyznacza częstotliwość dokładniej: minimum globalne jest ostrzejsze. Dolin jednak przybywa i stają się one węższe: dla okna 3 s funkcja ma ${plN(J3.mins.length, 'minimum', 'minima', 'minimów')}, a dolina globalna zajmuje $${pct(J3.best.share)}$ zakresu; dla 10 s liczba minimów rośnie do ${J10.mins.length}, a dolina zajmuje tylko $${pct(J10.best.share)}$. Do osiągnięcia poziomu $90\%$ potrzeba wtedy co najmniej ${need(J3.best.share)} startów dla krótszego okna i ${need(J10.best.share)} dla dłuższego. Lepsze dane dają dokładniejszą odpowiedź, ale utrudniają jej znalezienie.` },
    { t: 'Start przy granicy zakresu', q: R`Wskaż punkt startowy tuż przy lewej albo prawej krawędzi wykresu. **Zastanów się:** gdzie kończy pracę optymalizator, gdy dolina wychodzi poza dozwolony zakres? Po co w ogóle ograniczać częstotliwość?`,
      acts: [['Start z 0.55 Hz', () => { setSig(0, 'jog', 5); one(0.55); }], ['Start z 4.95 Hz', () => { setSig(0, 'jog', 5); one(4.95); }]],
      a: R`Jeśli koszt maleje aż do granicy, optymalizator zatrzymuje się na niej. Taki wynik nie jest dnem doliny: pochodna nie jest tam równa zeru, a rozwiązanie leży na brzegu tylko dlatego, że dalej iść nie wolno. Wynik na granicy zakresu jest zawsze sygnałem ostrzegawczym. Ograniczenia są jednak potrzebne: wykluczają odpowiedzi bez sensu fizycznego (nikt nie stawia dziesięciu kroków na sekundę), a bez dolnej granicy sinusoida o bardzo małej częstotliwości dopasowywałaby powolne zmiany poziomu sygnału zamiast rytmu kroków.` },
    { t: 'Najgłębsza dolina a właściwa odpowiedź', q: R`Wybierz marsz osoby A, okno 5 s i 40 startów. **Zastanów się:** minimum globalne leży poniżej $1$ Hz. Czy ta osoba naprawdę stawia mniej niż jeden krok na sekundę?`,
      acts: [['Marsz, 40 startów', () => { setSig(0, 'walk', 5); many(40); }]],
      a: R`Nie. Minimum globalne przy $${tn(W5.best.x, 3)}$ Hz odpowiada wymachowi ręki, który powtarza się raz na dwa kroki. Rytm kroków to sąsiednie minimum przy $${tn(w2.x, 3)}$ Hz, tylko nieznacznie płytsze (koszt $${tn(w2.f, 3)}$ wobec $${tn(W5.best.f, 3)}$). Optymalizacja odpowiada dokładnie na to pytanie, które zapisano w funkcji kosztu: „jaka pojedyncza sinusoida najlepiej pasuje do sygnału?”. Czy jest to odpowiedź na pytanie praktyczne, musi ocenić człowiek. Znalezienie minimum globalnego nie zwalnia z myślenia o modelu.` },
  ]);
  const next = el('div', '', box('nb', 'A gdyby po prostu sprawdzić wszystkie wartości?', R`Dla jednej niewiadomej to dobry pomysł: wystarczy obliczyć koszt w kilkuset punktach i wybrać najmniejszy. Tak powstał wykres na tej stronie. Przy dziesięciu niewiadomych siatka o stu wartościach na każdą z nich miałaby $100^{10}$ punktów. Dlatego w zadaniach wielowymiarowych łączy się losowe punkty startowe z szybką metodą lokalną. Funkcja straty sieci neuronowej też ma bardzo wiele minimów lokalnych; tam pomaga szum mini-paczek z części 3, który wytrąca punkt z płytkich dolin.`));
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, next);
  draw();
  return { el: root };
}

/* =====================================================================
   Part 5: evaluating a classifier (real smartwatch data, people not seen in training)
   ===================================================================== */
function PrClf() {
  const TR = WISDM.train, TE = WISDM.test, YT = TE.map(r => r[4]), NAMES = ['odchylenie standardowe', 'rozstęp', 'częstotliwość dominująca', 'średnia'];
  const MODELS = [{ cols: [3], label: 'średnia' }, { cols: [1], label: 'rozstęp' }, { cols: [0, 1, 2, 3], label: 'cztery cechy' }], LAMS = [0, 0.01, 0.1, 1], FITS = {};
  const get = (mi, lam) => { const key = mi + '|' + lam; if (!FITS[key]) { const m = PM.logistic(TR, MODELS[mi].cols, lam), p = m.prob(TE); FITS[key] = { w: m.w, p, roc: PM.roc(p, YT) }; } return FITS[key]; };
  const S = { mi: 0, lam: 0, thr: 0.5 };
  const NP = YT.filter(Boolean).length, NN = YT.length - NP;
  const root = el('div', 'intro'); root.dataset.ctx = 'pr-clf';
  prHead(root, 5, prPart('klasyfikator').title); prLinks(root, 'klasyfikator');
  const story = el('div', 'intro-top');
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zegarek ma sam włączać zapis treningu, gdy wykryje bieg. Każde 5-sekundowe okno sygnału ma etykietę $y\in\{0,1\}$: $1$ oznacza bieg, a $0$ marsz. Model regresji logistycznej, ten sam co na stronie o uczeniu maszynowym, oblicza najpierw kombinację liniową cech $z=w^{\mathsf{T}}x$, a potem zamienia ją funkcją sigmoidalną na prawdopodobieństwo biegu:

$$\hat{p}=\sigma(z)=\frac{1}{1+e^{-z}}$$

Zegarek zgłasza bieg, gdy $\hat{p}$ osiąga próg decyzji $p_{\text{próg}}$.

**Uczenie.** Wagi $w$ wyznacza się przez minimalizację binarnej entropii krzyżowej (binary cross-entropy, BCE):

$$\mathcal{L}(w)=-\frac{1}{n}\sum_{i=1}^{n}\Bigl[\,y_i\ln\hat{p}_i+(1-y_i)\ln(1-\hat{p}_i)\,\Bigr]$$

Ta funkcja straty jest wypukła, więc nie ma minimów lokalnych innych niż globalne. Po dodaniu kary $L_2$ z części 2, czyli $\lambda\lVert w\rVert_2^2$, nazywa się regularyzowaną entropią krzyżową. Kara nie obejmuje wyrazu wolnego $w_0$.

**Dwa rodzaje błędów.** Fałszywy alarm (false positive): marsz uznany za bieg, zegarek zaczyna zapis podczas spaceru. Przeoczenie (false negative): bieg uznany za marsz, trening nie zostaje zapisany. Przesuwanie progu zamienia jeden rodzaj błędu na drugi. Wszystkie cztery możliwości zbiera [[confm|macierz pomyłek]] (confusion matrix).

**Dwie miary.** [[tpr|Czułość]] (sensitivity) to odsetek okien biegu, które model wykrył. [[fpr|Odsetek fałszywych alarmów]] to część okien marszu uznanych za bieg. Dokładność (accuracy) łączy oba rodzaje błędów w jedną liczbę i przez to ukrywa, który z nich dominuje.

**Wszystkie progi naraz.** Krzywa ROC pokazuje czułość i odsetek fałszywych alarmów dla każdego progu. Pole pod nią, [[auc|AUC]], ocenia model niezależnie od wyboru progu.

**To samo w medycynie.** W teście diagnostycznym przeoczenie to niewykryta choroba, a fałszywy alarm to zdrowa osoba skierowana na dalsze badania. Analiza jest identyczna, zmienia się tylko cena każdego błędu.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: rzeczywiste pomiary</h3>
      <dl class="kvs"><div class="kv"><dt>Zbiór treningowy</dt><dd>${plN(TR.length, 'okno', 'okna', 'okien')}, ${WISDM.people[0]} osoby</dd></div><div class="kv"><dt>Zbiór testowy</dt><dd>${TE.length} okien, ${WISDM.people[1]} innych osób</dd></div><div class="kv"><dt>Okna biegu w zbiorze testowym</dt><dd>${NP}</dd></div><div class="kv"><dt>Okna marszu w zbiorze testowym</dt><dd>${NN}</dd></div></dl>
      <p class="note">Wszystkie liczby na tej stronie dotyczą zbioru testowego, czyli osób, których model nie widział podczas uczenia. Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const mC = Chips({ label: 'Cechy modelu', aria: 'cechy modelu', value: 0, options: MODELS.map((m, i) => ({ v: i, label: m.label })) });
  const lC = Chips({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', value: 0, options: LAMS.map(l => ({ v: l, label: String(l) })) });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Model</h3>'; c1.append(mC.el, lC.el);
  const wBox = el('div', 'pr-w'); c1.append(wBox);
  const tS = Slider({ label: R`Próg decyzji $p_{\text{próg}}$`, aria: 'próg decyzji', min: 0.01, max: 0.99, step: 0.01, value: 0.5 });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Decyzja</h3>'; c2.append(tS.el);
  c2.append(el('small', 'fix3', 'Próg można też ustawić kliknięciem albo przeciągnięciem na wykresie wyników modelu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pH = new Plot({ xlabel: R`\hat{p}`, aria: 'Prawdopodobieństwo biegu przypisane przez model oknom testowym, osobno dla marszu i biegu, z progiem decyzji', yticks: [] });
  const pR = new Plot({ equal: true, xlabel: R`\text{odsetek fałszywych alarmów}`, ylabel: R`\text{czułość}`, aria: 'Krzywa ROC z punktem odpowiadającym bieżącemu progowi' });
  const hCard = plotCard('Wyniki modelu dla okien testowych <small>kliknij, aby ustawić próg</small>', pH,
    legend([['dot', C.red, 'okna biegu (u góry)'], ['dot', C.ink3, 'okna marszu (u dołu)'], ['line', C.black, 'próg decyzji'], ['ring', C.black, 'błędne decyzje']]));
  hCard.append(el('p', 'note', 'Na prawo od progu model zgłasza bieg. Punkty rozsunięto w pionie, aby się nie zasłaniały.'));
  const rCard = plotCard('Krzywa ROC', pR, legend([['line', C.green, 'wybrany model'], ['line', C.ghost, 'pozostałe modele'], ['dash', C.ink3, 'zgadywanie losowe'], ['dot', C.black, 'bieżący próg']]));
  rCard.append(el('p', 'note', 'Lewy górny róg oznacza model idealny: wszystkie biegi wykryte, żadnego fałszywego alarmu.'));
  const plots = el('div', 'plots'); plots.append(hCard, rCard);
  const cm = el('section', 'card');
  cm.innerHTML = `<h3 class="card-h">Macierz pomyłek dla bieżącego progu</h3><div class="tblw"><table class="cm"><thead><tr><th></th><th>Model zgłasza: bieg</th><th>Model zgłasza: marsz</th></tr></thead><tbody>
    <tr><th>W rzeczywistości: bieg</th><td class="ok"><b data-k="tp"></b><span>wykryte biegi (TP)</span></td><td class="err"><b data-k="fn"></b><span>przeoczenia (FN)</span></td></tr>
    <tr><th>W rzeczywistości: marsz</th><td class="err"><b data-k="fp"></b><span>fałszywe alarmy (FP)</span></td><td class="ok"><b data-k="tn"></b><span>poprawnie rozpoznane marsze (TN)</span></td></tr></tbody></table></div>`;
  const stats = Stats([['tpr', 'Czułość', 'tpr'], ['fpr', 'Odsetek fałszywych alarmów', 'fpr'], ['spec', 'Swoistość', 'fpr'], ['acc', 'Dokładność', 'accur'], ['prec', 'Trafne zgłoszenia biegu', null], ['auc', 'Pole pod krzywą ROC (AUC)', 'auc']]);
  const chal = Challenge('praktyka-klasyfikator', R`Ten sam schemat ma posłużyć w badaniu przesiewowym, w którym nie wolno przeoczyć ani jednego przypadku. Dobierz cechy modelu, karę i próg tak, aby model wykrył wszystkie $${NP}$ okna biegu i zgłosił najwyżej $35$ fałszywych alarmów.`);
  main.append(status, plots, cm, stats.el, chal.el); lab.append(side, main);

  const jit = i => ((i * 2654435761 >>> 0) % 1000) / 1000, YJ = YT.map((y, i) => (y ? 0.55 + 0.32 * jit(i) : 0.06 + 0.36 * jit(i)));
  function draw() {
    const F = get(S.mi, S.lam), c = PM.confusion(F.p, YT, S.thr), pts = F.p.map((p, i) => [p, YJ[i]]);
    pH.setView(-0.02, 1.02, 0, 1);
    pH.draw = q => {
      const g = q.c; g.fillStyle = C.greyT; g.fillRect(q.X(S.thr), q.Y(1), q.X(1.02) - q.X(S.thr), q.Y(0) - q.Y(1));
      q.hline(0.5, { color: C.line2 });
      q.dots(pts.filter((_, i) => !YT[i]), { color: C.ink3, r: 2.6, alpha: 0.6 }); q.dots(pts.filter((_, i) => YT[i]), { color: C.red, r: 2.6, alpha: 0.6 });
      q.dots(pts.filter((_, i) => (F.p[i] >= S.thr) !== !!YT[i]), { fill: null, stroke: C.black, color: C.black, r: 5, lw: 1.5 });
      q.vline(S.thr, { color: C.black, width: 2.2 });
      q.label(S.thr, 0.985, [['model zgłasza bieg →', 'b']], { dx: 8, size: 14 }); q.label(S.thr, 0.985, [['← model zgłasza marsz', 'b']], { dx: -8, align: 'right', size: 14 });
    };
    pH.render();
    pR.setView(-0.03, 1.03, -0.03, 1.03);
    pR.draw = q => {
      q.seg(0, 0, 1, 1, { dash: [5, 4], color: C.ink3, width: 1.4 });
      MODELS.forEach((m, i) => { if (i !== S.mi) q.path(get(i, S.lam).roc.pts, { color: C.ghost, width: 1.5 }); });
      q.path(F.roc.pts, { color: C.green, width: 2.6 }); q.dots([[c.fpr, c.tpr]], { color: C.black, r: 6, stroke: '#fff', lw: 1.5 });
    };
    pR.render();
    for (const k of ['tp', 'fn', 'fp', 'tn']) cm.querySelector(`[data-k=${k}]`).textContent = c[k];
    stats.set({ tpr: pct(c.tpr), fpr: pct(c.fpr), spec: pct(1 - c.fpr), acc: pct(c.acc), prec: Number.isFinite(c.prec) ? pct(c.prec) : '—', auc: num(F.roc.auc, 4) });
    wBox.innerHTML = `<span class="pr-wt">Wagi po uczeniu</span><dl class="pr-wl">${MODELS[2].cols.map(k => { const j = MODELS[S.mi].cols.indexOf(k); return `<div><dt>${NAMES[k]}</dt><dd>${j < 0 ? '—' : num(F.w[j + 1], 3)}</dd></div>`; }).join('')}<div><dt>wyraz wolny</dt><dd>${num(F.w[0], 3)}</dd></div></dl>`;
    chal.set(c.fn === 0 && c.fp <= 35, `przeoczenia: ${c.fn}, fałszywe alarmy: ${c.fp}.`);
    status.textContent = `Przy progu ${num(S.thr, 2)} model wykrywa ${c.tp} z ${NP} okien biegu i zgłasza ${plN(c.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')} na ${plN(NN, 'okno', 'okna', 'okien')} marszu.`;
  }
  mC.onchange = v => { S.mi = v; draw(); }; lC.onchange = v => { S.lam = v; draw(); }; tS.oninput = v => { S.thr = v; draw(); };
  pH.pickable(x => { tS.set(Math.round(Math.max(0.01, Math.min(0.99, x)) * 100) / 100); });
  root._live = () => { const F = get(S.mi, S.lam), c = PM.confusion(F.p, YT, S.thr); return { thr: `$p_{\\text{próg}}=${tn(S.thr, 2)}$`, confm: `TP = ${c.tp}, FP = ${c.fp}, FN = ${c.fn}, TN = ${c.tn}`, tpr: `${c.tp} z ${NP}, czyli ${pct(c.tpr)}`, fpr: `${c.fp} z ${NN}, czyli ${pct(c.fpr)}; swoistość: ${pct(1 - c.fpr)}`,
    auc: `wybrany model: ${num(F.roc.auc, 4)}`, accur: `zbiór testowy: ${pct(c.acc)}`, ridgelam: `$\\lambda=${S.lam}$`, nsamp: `liczba okien treningowych: $n=${TR.length}$`, wcoef: `wagi cech: $${tv(F.w.slice(1), 3)}$`, icept: `$w_0=${tn(F.w[0], 3)}$` }; };

  // ---------- numerically stable sigmoid
  const sg = el('section', 'card pr-sig');
  sg.innerHTML = `<h3 class="pipe-h">Funkcja sigmoidalna odporna na przepełnienie</h3><div class="pr-sig-in"><div class="prose">${md(R`Wzór $\sigma(z)=\dfrac{1}{1+e^{-z}}$ jest poprawny matematycznie, ale w arytmetyce zmiennoprzecinkowej zawodzi. Największa liczba podwójnej precyzji to około $1.8\cdot 10^{308}$, więc $e^{710}$ jest już nieskończonością. Dla dużego ujemnego $z$ wyrażenie $e^{-z}$ przekracza zakres liczb zmiennoprzecinkowych: następuje przepełnienie (overflow).

Równoważny wzór $\sigma(z)=\dfrac{e^{z}}{1+e^{z}}$ ma tę samą wadę dla dużego dodatniego $z$, a wtedy wynikiem jest iloraz dwóch nieskończoności, czyli wartość nieokreślona (NaN).

**Rozwiązanie.** Dla $z\ge 0$ stosuje się pierwszy wzór, a dla $z<0$ drugi. Funkcja wykładnicza otrzymuje wtedy zawsze argument niedodatni i nigdy nie przekracza zakresu.

**Druga pułapka.** Entropia krzyżowa zawiera $\ln\hat{p}$. Gdy model jest całkowicie pewny i się myli, $\hat{p}$ zaokrągla się do zera, a $\ln 0=-\infty$. Dlatego do argumentu logarytmu dodaje się bardzo małą stałą.`)}</div><div class="pr-sig-demo"></div></div>`;
  const zS = Slider({ label: R`Kombinacja liniowa $z$`, aria: 'kombinacja liniowa z', min: -800, max: 800, step: 10, value: -800 });
  const zt = el('div', 'tblw'), demo = sg.querySelector('.pr-sig-demo'); demo.append(zS.el, zt);
  demo.append(el('p', 'note', 'Wartości obliczono w tej przeglądarce, w tej samej arytmetyce podwójnej precyzji, której używa Python. Biblioteka NumPy przy przepełnieniu dodatkowo wypisuje ostrzeżenie (<code>overflow encountered in exp</code>).'));
  const fx = v => (Number.isNaN(v) ? { t: 'NaN', bad: true } : !Number.isFinite(v) ? { t: v > 0 ? '∞' : '−∞', bad: true } : { t: num(v, 5), bad: false });
  function drawZ() {
    const z = zS.value, en = Math.exp(-z), ep = Math.exp(z), a = 1 / (1 + en), b = ep / (1 + ep), s = PM.sigmoid(z), cell = (v, res) => { const f = fx(v); return `<td class="${f.bad || (res && Number.isNaN(v)) ? 'bad' : ''}">${f.t}</td>`; };
    zt.innerHTML = `<table class="tbl fixedt pr-zt"><thead><tr><th>Wzór</th><th>Funkcja wykładnicza</th><th>Wynik</th></tr></thead><tbody>
      <tr><td>${K(R`\dfrac{1}{1+e^{-z}}`)}</td>${cell(en)}${cell(a, true)}</tr><tr><td>${K(R`\dfrac{e^{z}}{1+e^{z}}`)}</td>${cell(ep)}${cell(b, true)}</tr>
      <tr class="hl"><td>wersja stabilna</td>${cell(z >= 0 ? en : ep)}${cell(s, true)}</tr><tr><td>strata ${K(R`-\ln\hat{p}`)} dla etykiety 1</td><td></td>${cell(-Math.log(s), true)}</tr></tbody></table>`;
  }
  zS.oninput = drawZ;

  const setM = (mi, lam, thr) => { mC.set(mi, false); lC.set(lam, false); S.mi = mi; S.lam = lam; tS.set(thr); };
  const F0 = get(0, 0), cA = PM.confusion(F0.p, YT, 0.5), cB = PM.confusion(F0.p, YT, 0.2), cC = PM.confusion(F0.p, YT, 0.8), A0 = get(2, 0), A1 = get(2, 0.01), aucs = MODELS.map((m, i) => `${m.label}: $${tn(get(i, 0).roc.auc, 3)}$`).join('; ');
  const missions = Missions('praktyka-klasyfikator', [
    { t: 'Przesuń próg', q: R`Wybierz model z jedną cechą, „średnia”, i przesuwaj próg decyzji. **Zastanów się:** których błędów przybywa, gdy próg maleje, a których, gdy rośnie? Czy istnieje próg, przy którym znikają oba rodzaje błędów?`,
      acts: [['Próg 0.5', () => setM(0, 0, 0.5)], ['Próg 0.2', () => setM(0, 0, 0.2)], ['Próg 0.8', () => setM(0, 0, 0.8)]],
      a: R`Przy progu $0.5$ model wykrywa ${cA.tp} z ${NP} biegów i zgłasza ${plN(cA.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}. Po obniżeniu progu do $0.2$ liczba wykrytych biegów rośnie do ${cB.tp}, ale liczba fałszywych alarmów do ${cB.fp}. Podwyższenie do $0.8$ zmniejsza liczbę alarmów do ${cC.fp}, lecz liczba przeoczonych biegów rośnie do ${cC.fn}. Zakresy wyników obu klas nachodzą na siebie, więc żaden próg nie usuwa obu rodzajów błędów naraz: można tylko wybrać, których ma być mniej.` },
    { t: 'Jaki próg do jakiego zastosowania', q: R`Rozważ dwa zastosowania tego samego modelu. W pierwszym zegarek sam zaczyna zapis treningu. W drugim ten sam schemat służy do badania przesiewowego, w którym „bieg” oznacza podejrzenie choroby. **Zastanów się:** w którą stronę przesunąć próg w każdym z nich?`,
      acts: [['Mało fałszywych alarmów', () => setM(0, 0, 0.8)], ['Wysoka czułość', () => setM(0, 0, 0.2)]],
      a: R`Zegarek, który co chwilę zaczyna zapis podczas spaceru, szybko zostanie wyłączony, więc tam warto ograniczać fałszywe alarmy wyższym progiem, godząc się na utratę początku części treningów. W badaniu przesiewowym przeoczenie choroby jest znacznie groźniejsze niż skierowanie zdrowej osoby na dodatkowe badanie, dlatego próg obniża się tak, aby uzyskać wysoką czułość. Próg nie jest własnością modelu, tylko decyzją o tym, ile kosztuje każdy z błędów. Model pozostaje ten sam.` },
    { t: 'Krzywa ROC i porównanie modeli', q: R`Przesuwaj próg i obserwuj czarny punkt na krzywej ROC. Potem przełączaj cechy modelu. **Zastanów się:** co zmienia się wraz z progiem, a co wraz z modelem? Który model jest najlepszy niezależnie od progu?`,
      acts: MODELS.map((m, i) => [m.label, () => setM(i, 0, 0.5)]),
      a: R`Próg przesuwa punkt wzdłuż krzywej: w prawo i w górę, gdy maleje. Sama krzywa się nie zmienia, bo opisuje model, a nie decyzję. Lepszy model ma krzywą bliżej lewego górnego rogu, czyli większe pole pod nią. Pola AUC dla trzech modeli: ${aucs}. Liczba ta jest prawdopodobieństwem, że losowo wybrane okno biegu otrzyma wyższy wynik niż losowo wybrane okno marszu. Zależy tylko od uporządkowania wyników, dlatego służy do porównywania modeli i do wyboru hiperparametrów, zanim ktokolwiek ustali próg.` },
    { t: 'Współliniowe cechy w klasyfikatorze', q: R`Wybierz model z czterema cechami i porównaj wagi po uczeniu bez kary i z karą $\lambda=0.01$. Odchylenie standardowe i rozstęp są silnie skorelowane (współczynnik korelacji $0.93$). **Zastanów się:** co dzieje się z ich wagami? Jak zmienia się pole AUC dla nowych osób?`,
      acts: [[R`Cztery cechy, $\lambda=0$`, () => setM(2, 0, 0.5)], [R`Cztery cechy, $\lambda=0.01$`, () => setM(2, 0.01, 0.5)], [R`Cztery cechy, $\lambda=1$`, () => setM(2, 1, 0.5)]],
      a: R`Bez kary wagi dwóch skorelowanych cech wynoszą $${tn(A0.w[1], 3)}$ i $${tn(A0.w[2], 3)}$: są duże i mają przeciwne znaki, dokładnie jak w długiej dolinie z części 2. Model twierdzi, że większy rozstęp przyspieszenia przemawia za marszem, co nie ma sensu. Z karą $\lambda=0.01$ wagi maleją do $${tn(A1.w[1], 3)}$ i $${tn(A1.w[2], 3)}$, a pole AUC dla nowych osób rośnie z $${tn(A0.roc.auc, 4)}$ do $${tn(A1.roc.auc, 4)}$. Zbyt silna kara ściąga z kolei wszystkie prawdopodobieństwa w stronę $0.5$: uporządkowanie okien prawie się nie zmienia, ale przy progu $0.5$ przybywa błędów, więc próg trzeba dobrać na nowo.` },
    { t: 'Dlaczego dokładność nie wystarcza', q: R`W tych danych okien biegu i marszu jest tyle samo. Wyobraź sobie tydzień noszenia zegarka: na $1000$ okien tylko $50$ to bieg. **Zastanów się:** jaką dokładność ma „model”, który zawsze odpowiada „marsz”? Jaką ma czułość?`,
      a: R`Dokładność wynosi $950/1000=95\%$, a czułość $0\%$: taki model nie wykrywa ani jednego biegu, a mimo to wygląda na bardzo dobry. Gdy klasy są nierównoliczne, a w medycynie jest tak prawie zawsze, dokładność mówi głównie o tym, która klasa jest liczniejsza. Dlatego oprócz niej podaje się macierz pomyłek oraz miary, które nie zależą od proporcji klas: czułość, swoistość i pole AUC.` },
  ]);
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, sg);
  draw(); drawZ();
  return { el: root };
}
