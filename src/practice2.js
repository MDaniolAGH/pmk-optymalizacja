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
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Tym razem przenosimy się na dane ze smartwatcha noszonego na nadgarstku. Chcemy wyznaczyć kadencję biegu, czyli częstotliwość powtarzania się impulsów przyspieszenia wywoływanych kolejnymi krokami. W tym celu do kilkusekundowego fragmentu sygnału akcelerometru dopasujemy funkcję harmoniczną:

$$\hat{y}(t)=c+a\cos(2\pi x t)+b\sin(2\pi x t)$$

Szukaną niewiadomą jest tutaj częstotliwość $x$ wyrażona w hercach. Dla ustalonej wartości $x$ model zależy liniowo od parametrów $a$, $b$ oraz $c$, więc ich najlepsze wartości możemy wyznaczyć bezpośrednio z układu równań normalnych. Dzięki temu cały problem sprowadza się do minimalizacji funkcji jednej zmiennej: $f(x)=\frac{1}{n}\sum_i r_i^2$.

**Problem.** Okazuje się jednak, że funkcja $f(x)$ jest niewypukła (non-convex) i ma bardzo wiele dolin. Sinusoida o innej częstotliwości także potrafi trafić w część maksimów sygnału, tworząc dodatkowe, płytsze minima. Optymalizator lokalny zbiega zawsze do dna tej doliny, w której zaczął, i zwraca minimum lokalne (local minimum). Nie musi ono być minimum globalnym (global minimum), a sam algorytm lokalny nie ma żadnego sposobu, by to sprawdzić.

**Rozwiązanie.** Aby temu zaradzić, sięgamy po strategię wielu startów (multi-start): losujemy $m$ punktów startowych $x_0^{(1)},\dots,x_0^{(m)}$ w dopuszczalnym przedziale, z każdego z nich uruchamiamy optymalizator lokalny, a na koniec wybieramy najlepsze rozwiązanie $x^{\star}$ o najmniejszej wartości funkcji kosztu. Jeżeli pojedynczy losowy start trafia do obszaru przyciągania minimum globalnego z prawdopodobieństwem $p$, to szansa, że trafi co najmniej jeden z $m$ niezależnych startów, wynosi $1-(1-p)^m$.

**Ograniczenia pudełkowe.** Zakres szukanej częstotliwości zawężamy do przedziału $[0.5,\ 5]$ Hz. Tego typu warunek nazywamy ograniczeniami pudełkowymi (<code>bounds</code>) — to najprostsza forma ograniczeń, w której każda szukana zmienna musi należeć do ustalonego przedziału $[l_j, u_j]$.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: rzeczywisty zapis ze smartwatcha</h3>
      <dl class="kvs"><div class="kv"><dt>Czujnik</dt><dd>akcelerometr, 20 Hz</dd></div><div class="kv"><dt>Sygnał</dt><dd>moduł przyspieszenia [g]</dd></div><div class="kv"><dt>Okno</dt><dd>3, 5 albo 10 sekund</dd></div></dl>
      <p class="note">Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. UCI Machine Learning Repository. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0. To te same nagrania, które wykorzystano na stronie o uczeniu maszynowym.</p>
      <p class="note"><strong>Optymalizator lokalny na tej stronie</strong> zbiega z punktu startowego w dół aż do dna doliny i zatrzymuje się na granicy zakresu, jeżeli funkcja kosztu maleje aż do brzegu. Solvery biblioteczne działają podobnie, choć przy dłuższym początkowym kroku potrafią czasem przeskoczyć do sąsiedniej doliny.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const who = Chips({ label: 'Osoba', aria: 'osoba', value: 0, options: DEMO.map((d, i) => ({ v: i, label: d.name.replace(/ \(.*/, '') })) });
  const act = Chips({ label: 'Czynność', aria: 'czynność', value: 'jog', options: [{ v: 'jog', label: 'bieg' }, { v: 'walk', label: 'marsz' }] });
  const win = Chips({ label: 'Długość okna', aria: 'długość okna', value: 5, options: [{ v: 3, label: '3 s' }, { v: 5, label: '5 s' }, { v: 10, label: '10 s' }] });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Sygnał</h3>'; c1.append(who.el, act.el, win.el);
  const mS = Slider({ label: R`Liczba startów $m$`, aria: 'liczba startów', min: 1, max: 80, step: 1, value: 1 });
  const bDraw = Btn('Losuj starty', 'pri', () => { S.seed++; random(); });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Punkty startowe</h3>'; c2.append(mS.el, bDraw);
  c2.append(el('small', 'fix3', 'Pojedynczy punkt startowy można też wskazać kliknięciem na wykresie kosztu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pF = new Plot({ ratio: '1 / 0.5', xlabel: R`x\ [\text{Hz}]`, ylabel: 'f(x)', aria: 'Koszt dopasowania sinusoidy w funkcji jej częstotliwości, z punktami startowymi i znalezionymi minimami' });
  const pS = new Plot({ ratio: '1 / 0.3', xlabel: R`t\ [\text{s}]`, ylabel: R`\lVert\mathbf{a}\rVert\ \text{[g]}`, aria: 'Sygnał akcelerometru i sinusoida o najlepszej znalezionej częstotliwości' });
  const fCard = plotCard('Funkcja kosztu w zależności od częstotliwości <small>kliknij, aby wybrać punkt startowy</small>', pF,
    legend([['line', C.black, R`funkcja kosztu $f(x)$`], ['ring', C.ink2, 'punkty startowe'], ['dot', C.red, 'znalezione minima lokalne'], ['star', C.green, 'najlepszy wynik'], ['sq', C.greenT2, 'obszar przyciągania minimum globalnego']]));
  fCard.append(el('p', 'note', 'Liczba pod minimum określa, ile uruchomień zakończyło się w tym punkcie. Oś pionowa nie zaczyna się od zera, aby płytkie doliny pozostały czytelne. Zielone tło wyznacza obszar przyciągania minimum globalnego — tylko start z tego przedziału prowadzi do właściwego rozwiązania.'));
  const sCard = plotCard('Sygnał i dopasowana sinusoida', pS, legend([['line', C.black, 'moduł przyspieszenia'], ['line', C.green, 'sinusoida o najlepszej znalezionej częstotliwości']]));
  const stats = Stats([['x', R`Najlepszy wynik $x^{\star}$`, 'xstar'], ['c', 'W przeliczeniu na minutę', null], ['f', R`Wartość funkcji kosztu $f(x^{\star})$`, 'f'], ['g', 'Czy to minimum globalne', null], ['d', 'Różne znalezione minima', null], ['p', R`Prawdopodobieństwo sukcesu: 1 start | $m$ startów`, 'phit']]);
  const chal = Challenge('praktyka-minima', R`Ustaw najmniejszą liczbę startów $m$, dla której prawdopodobieństwo znalezienia minimum globalnego osiąga co najmniej $95\%$. Skorzystaj ze wzoru $1-(1-p)^m$ oraz z prawdopodobieństwa $p$ dla pojedynczego startu podanego pod wykresami.`);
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
    const cMsg = pm >= 0.95 && before < 0.95 ? `Dla ${plN(mm, 'startu', 'startów', 'startów')} prawdopodobieństwo trafienia w minimum globalne wynosi ${pct(pm)} — to najmniejsza liczba startów osiągająca próg 95%.`
      : pm >= 0.95 ? `Dla ${plN(mm, 'startu', 'startów', 'startów')} prawdopodobieństwo sukcesu wynosi ${pct(pm)}, ale próg 95% osiąga już mniejsza liczba startów.`
      : `Dla ${plN(mm, 'startu', 'startów', 'startów')} prawdopodobieństwo trafienia w minimum globalne wynosi ${pct(pm)} — to wciąż poniżej wymaganych 95%.`;
    chal.set(pm >= 0.95 && before < 0.95, cMsg);
    status.className = 'status';
    status.textContent = runs.length === 1 ? `Start z ${num(runs[0].x0, 3)} Hz: optymalizator zbiegł do ${num(best.x, 3)} Hz. ${glob ? 'Jest to minimum globalne.' : 'Jest to minimum lokalne — dopasowana sinusoida źle odwzorowuje sygnał, lecz metoda lokalna nie potrafi tego wykryć.'}`
      : `Uruchomiono ${plN(runs.length, 'start', 'starty', 'startów')}, uzyskując ${plN(found.size, 'minimum', 'różne minima', 'różnych minimów')}. Najlepszy wynik ${glob ? 'pokrywa się z minimum globalnym' : 'jest jedynie minimum lokalnym — żaden start nie trafił do zielonego przedziału'}.`;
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
    { t: 'Jeden start, różne wyniki', q: R`Wybierz bieg osoby A i okno 5 s. Klikaj różne punkty na wykresie kosztu albo użyj przycisków. **Zastanów się:** po czym optymalizator lokalny mógłby rozpoznać, że zatrzymał się w minimum lokalnym, i jak wygląda wówczas dopasowana sinusoida?`,
      acts: [['Start z 1.6 Hz', () => { setSig(0, 'jog', 5); one(1.6); }], ['Start z 2.6 Hz', () => { setSig(0, 'jog', 5); one(2.6); }], ['Start z 4.0 Hz', () => { setSig(0, 'jog', 5); one(4.0); }]],
      a: R`Po niczym. W dnie każdej doliny pochodna zeruje się, a każdy niewielki krok w lewo lub w prawo zwiększa koszt, więc kryterium zbieżności metody lokalnej zostaje spełnione. Różnicę widać dopiero po zestawieniu kilku wyników: minimum globalne leży przy $${tn(J5.best.x, 3)}$ Hz z kosztem $${tn(J5.best.f, 3)}$, podczas gdy minima lokalne mają koszt mniej więcej dwukrotnie wyższy, a odpowiadająca im sinusoida jest niemal płaska albo rozbiega się z rytmem kroków. Funkcja ma tu ${plN(J5.mins.length, 'minimum', 'minima', 'minimów')}, a wynik zależy wyłącznie od punktu startowego.` },
    { t: 'Ile startów potrzeba', q: R`Ustaw kilka startów i kilkukrotnie je wylosuj, a potem zwiększ ich liczbę. **Zastanów się:** jak często $5$ startów odnajduje minimum globalne? Ilu startów potrzeba, aby prawdopodobieństwo sukcesu osiągnęło $90\%$?`,
      acts: [['5 startów', () => { setSig(0, 'jog', 5); many(5); }], ['25 startów', () => { setSig(0, 'jog', 5); many(25); }], ['60 startów', () => { setSig(0, 'jog', 5); many(60); }]],
      a: R`Obszar przyciągania minimum globalnego obejmuje $${pct(J5.best.share)}$ przedziału poszukiwań — tyle wynosi prawdopodobieństwo sukcesu pojedynczego startu. Dla $5$ startów rośnie ono do $${pm(J5.best.share, 5)}$, dla $25$ do $${pm(J5.best.share, 25)}$, a dla $60$ aż do $${pm(J5.best.share, 60)}$. Osiągnięcie progu $90\%$ wymaga co najmniej ${plN(need(J5.best.share), 'startu', 'startów', 'startów')}. Każdy start oznacza osobny przebieg optymalizacji, więc wyższa pewność podnosi koszt obliczeń. W rzeczywistych zadaniach wielkość obszaru przyciągania jest nieznana, dlatego liczbę startów dobiera się z zapasem i sprawdza, czy najlepsze rozwiązanie powtarza się w kilku przebiegach.` },
    { t: 'Dłuższe okno, węższe obszary przyciągania', q: R`Zmieniaj długość okna przy tej samej liczbie startów. **Zastanów się:** dłuższy zapis dostarcza więcej informacji o częstotliwości — czy ułatwia także pracę optymalizatorowi?`,
      acts: [['Okno 3 s, 25 startów', () => { setSig(0, 'jog', 3); many(25); }], ['Okno 10 s, 25 startów', () => { setSig(0, 'jog', 10); many(25); }]],
      a: R`Dłuższe okno pozwala wyznaczyć częstotliwość precyzyjniej, ponieważ minimum globalne staje się węższe i ostrzejsze. Jednocześnie rośnie jednak liczba minimów lokalnych i maleje szerokość ich obszarów przyciągania: dla okna 3 s funkcja ma ${plN(J3.mins.length, 'minimum', 'minima', 'minimów')}, a obszar przyciągania minimum globalnego zajmuje $${pct(J3.best.share)}$ przedziału, podczas gdy dla 10 s liczba minimów wzrasta do ${J10.mins.length}, a udział tego obszaru spada do $${pct(J10.best.share)}$. Uzyskanie $90\%$ pewności wymaga więc co najmniej ${plN(need(J3.best.share), 'startu', 'startów', 'startów')} dla okna 3 s oraz aż ${plN(need(J10.best.share), 'startu', 'startów', 'startów')} dla okna 10 s. Dłuższy pomiar zwiększa dokładność wyznaczenia częstotliwości, ale utrudnia samo znalezienie minimum globalnego.` },
    { t: 'Start w pobliżu granicy przedziału', q: R`Wskaż punkt startowy tuż przy lewej lub prawej krawędzi wykresu. **Zastanów się:** gdzie zatrzymuje się optymalizator, jeśli funkcja kosztu maleje aż do brzegu zakresu, i dlaczego w ogóle wprowadza się ograniczenia częstotliwości?`,
      acts: [['Start z 0.55 Hz', () => { setSig(0, 'jog', 5); one(0.55); }], ['Start z 4.95 Hz', () => { setSig(0, 'jog', 5); one(4.95); }]],
      a: R`Gdy funkcja kosztu maleje aż do granicy przedziału, optymalizator zatrzymuje się na brzegu. Taki punkt nie leży wewnątrz przedziału, lecz na jego granicy (ograniczenie jest aktywne) — pochodna na ogół nie wynosi tam zero, a rozwiązanie wynika wyłącznie z ograniczenia pudełkowego. Minimum leżące dokładnie na granicy zakresu powinno zawsze skłonić do weryfikacji przyjętych granic. Same ograniczenia są jednak potrzebne: eliminują wartości niefizyczne (np. dziesięć kroków na sekundę), a brak dolnej granicy sprawiłby, że sinusoida o bardzo niskiej częstotliwości dopasowywałaby powolny dryf sygnału zamiast rytmu kroków.` },
    { t: 'Minimum globalne a sens fizyczny', q: R`Wybierz marsz osoby A, okno 5 s i 40 startów. **Zastanów się:** minimum globalne leży poniżej $1$ Hz. Czy ta osoba rzeczywiście stawia mniej niż jeden krok na sekundę?`,
      acts: [['Marsz, 40 startów', () => { setSig(0, 'walk', 5); many(40); }]],
      a: R`Nie. Minimum globalne przy $${tn(W5.best.x, 3)}$ Hz odpowiada cyklowi wymachu ręki, który powtarza się raz na dwa kroki. Częstotliwości kroków odpowiada sąsiednie minimum o niemal tej samej wartości funkcji kosztu przy $${tn(w2.x, 3)}$ Hz ($${tn(w2.f, 3)}$ wobec $${tn(W5.best.f, 3)}$). Optymalizacja odpowiada ściśle na pytanie sformułowane w funkcji kosztu: która pojedyncza sinusoida najlepiej przybliża przebieg sygnału. O tym, czy to rozwiązanie odpowiada szukanej wielkości fizycznej, musi rozstrzygnąć analiza modelu i samego sygnału.` },
  ]);
  const next = el('div', '', box('nb', 'A gdyby po prostu sprawdzić wszystkie wartości?', R`Dla jednej zmiennej przeszukanie siatki kilkuset punktów jest proste i skuteczne — dokładnie tak wygenerowaliśmy wykres funkcji kosztu na tej stronie. Gdy jednak mamy choćby dziesięć parametrów, siatka po sto wartości w każdym wymiarze oznaczałaby już $100^{10}$ wywołań funkcji kosztu. Dlatego w zadaniach wielowymiarowych łączymy losowanie punktów startowych z szybką metodą lokalną. Z wieloma minimami lokalnymi spotykamy się również przy uczeniu sieci neuronowych, gdzie szum gradientu mini-paczek (część 3) pomaga wydostać się z płytkich minimów lokalnych.`));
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
  story.innerHTML = `<div class="prose">${md(R`**Sytuacja.** Zostajemy przy danych ze smartwatcha, ale stawiamy przed nim inne zadanie: ma automatycznie wykrywać bieg i uruchamiać rejestrację treningu. Każdemu 5-sekundowemu oknu sygnału przypisaliśmy etykietę $y\in\{0,1\}$, gdzie $1$ oznacza bieg, a $0$ marsz. Znany ze strony o uczeniu maszynowym model regresji logistycznej oblicza najpierw kombinację liniową cech $z=w^{\mathsf{T}}x$, a następnie zamienia ją funkcją sigmoidalną na prawdopodobieństwo biegu:

$$\hat{p}=\sigma(z)=\frac{1}{1+e^{-z}}$$

Gdy obliczone prawdopodobieństwo $\hat{p}$ osiągnie lub przekroczy ustalony próg decyzji $p_{\text{próg}}$, zegarek klasyfikuje okno jako bieg.

**Uczenie.** Wagi $w$ wyznaczamy, minimalizując binarną entropię krzyżową (binary cross-entropy, BCE):

$$\mathcal{L}(w)=-\frac{1}{n}\sum_{i=1}^{n}\Bigl[\,y_i\ln\hat{p}_i+(1-y_i)\ln(1-\hat{p}_i)\,\Bigr]$$

Ta funkcja straty jest wypukła, więc nie ma innych minimów lokalnych poza globalnym. Jeśli dodamy do niej karę $L_2$ z części 2 ($\lambda\lVert w\rVert_2^2$), otrzymamy regularyzowaną entropię krzyżową — podobnie jak wcześniej, wyraz wolny $w_0$ pozostawiamy bez kary.

**Dwa rodzaje błędów.** W praktyce nie wszystkie pomyłki są sobie równe. Fałszywy alarm (false positive) pojawia się wtedy, gdy marsz zostanie uznany za bieg i zegarek włączy zapis podczas zwykłego spaceru. Przeoczenie (false negative) oznacza z kolei bieg zaklasyfikowany jako marsz, przez co trening w ogóle się nie zapisze. Przesuwając próg decyzji, zamieniamy jeden rodzaj błędu na drugi, a wszystkie cztery możliwe przypadki zestawiamy w [[confm|macierzy pomyłek]] (confusion matrix).

**Podstawowe miary.** Aby dokładnie ocenić klasyfikator, posługujemy się dwiema uzupełniającymi się miarami: [[tpr|czułość]] (sensitivity, TPR) pokazuje, jaki odsetek okien biegu udało się wykryć, natomiast [[fpr|odsetek fałszywych alarmów]] (FPR) mówi, jaka część okien marszu została błędnie uznana za bieg. Sama dokładność (accuracy) miesza oba rodzaje błędów w jedną liczbę i ukrywa, który z nich przeważa.

**Ocena w całym zakresie progów.** Jeśli prześledzimy czułość i odsetek fałszywych alarmów dla wszystkich możliwych progów, dostaniemy krzywą ROC. Pole pod tą krzywą, czyli [[auc|AUC]], pozwala nam porównywać różne modele jeszcze zanim ustalimy konkretny próg decyzji.

**Analogia medyczna.** Dokładnie te same narzędzia stosujemy w diagnostyce przesiewowej: tam przeoczenie oznacza nierozpoznaną chorobę, a fałszywy alarm — skierowanie zdrowej osoby na dodatkowe badania. Matematyka oceny pozostaje taka sama, zmienia się jedynie względny koszt obu błędów.`)}</div>
    <div class="card intro-data"><h3 class="card-h">Dane: rzeczywiste pomiary</h3>
      <dl class="kvs"><div class="kv"><dt>Zbiór treningowy</dt><dd>${plN(TR.length, 'okno', 'okna', 'okien')}, ${plN(WISDM.people[0], 'osoba', 'osoby', 'osób')}</dd></div><div class="kv"><dt>Zbiór testowy</dt><dd>${plN(TE.length, 'okno', 'okna', 'okien')}, ${plN(WISDM.people[1], 'inna osoba', 'inne osoby', 'innych osób')}</dd></div><div class="kv"><dt>Okna biegu w zbiorze testowym</dt><dd>${NP}</dd></div><div class="kv"><dt>Okna marszu w zbiorze testowym</dt><dd>${NN}</dd></div></dl>
      <p class="note">Wszystkie prezentowane poniżej metryki wyznaczono na zbiorze testowym, złożonym z osób nieuczestniczących w uczeniu modelu. Źródło: Weiss, G. (2019). <em>WISDM Smartphone and Smartwatch Activity and Biometrics Dataset</em>. <a href="https://doi.org/10.24432/C5HK59" rel="noopener">https://doi.org/10.24432/C5HK59</a>. Licencja CC BY 4.0.</p></div>`;

  const lab = el('div', 'lab'), side = el('aside', 'lab-side'), main = el('div', 'lab-main');
  const mC = Chips({ label: 'Cechy modelu', aria: 'cechy modelu', value: 0, options: MODELS.map((m, i) => ({ v: i, label: m.label })) });
  const lC = Chips({ label: R`Parametr regularyzacji $\lambda$`, aria: 'parametr regularyzacji lambda', value: 0, options: LAMS.map(l => ({ v: l, label: String(l) })) });
  const c1 = el('section', 'card'); c1.innerHTML = '<h3 class="card-h">Model</h3>'; c1.append(mC.el, lC.el);
  const wBox = el('div', 'pr-w'); c1.append(wBox);
  const tS = Slider({ label: R`Próg decyzji $p_{\text{próg}}$`, aria: 'próg decyzji', min: 0.01, max: 0.99, step: 0.01, value: 0.5 });
  const c2 = el('section', 'card'); c2.innerHTML = '<h3 class="card-h">Decyzja</h3>'; c2.append(tS.el);
  c2.append(el('small', 'fix3', 'Próg można również zmienić, klikając lub przeciągając na wykresie wyników modelu.'));
  side.append(c1, c2);
  const status = el('p', 'status'); status.setAttribute('role', 'status');
  const pH = new Plot({ xlabel: R`\hat{p}`, aria: 'Prawdopodobieństwo biegu przypisane przez model oknom testowym, osobno dla marszu i biegu, z progiem decyzji', yticks: [] });
  const pR = new Plot({ equal: true, xlabel: R`\text{odsetek fałszywych alarmów}`, ylabel: R`\text{czułość}`, aria: 'Krzywa ROC z punktem odpowiadającym bieżącemu progowi' });
  const hCard = plotCard('Wyniki modelu dla okien testowych <small>kliknij, aby ustawić próg</small>', pH,
    legend([['dot', C.red, 'okna biegu (u góry)'], ['dot', C.ink3, 'okna marszu (u dołu)'], ['line', C.black, 'próg decyzji'], ['ring', C.black, 'błędne decyzje']]));
  hCard.append(el('p', 'note', 'Na prawo od pionowej linii progu model klasyfikuje okno jako bieg. Punkty rozsunięto w pionie wyłącznie dla poprawy czytelności.'));
  const rCard = plotCard('Krzywa ROC', pR, legend([['line', C.green, 'wybrany model'], ['line', C.ghost, 'pozostałe modele'], ['dash', C.ink3, 'zgadywanie losowe'], ['dot', C.black, 'bieżący próg']]));
  rCard.append(el('p', 'note', 'Lewy górny róg odpowiada klasyfikatorowi idealnemu: pełnej czułości przy zerowym odsetku fałszywych alarmów.'));
  const plots = el('div', 'plots'); plots.append(hCard, rCard);
  const cm = el('section', 'card');
  cm.innerHTML = `<h3 class="card-h">Macierz pomyłek dla bieżącego progu</h3><div class="tblw"><table class="cm"><thead><tr><th></th><th>Predykcja: bieg</th><th>Predykcja: marsz</th></tr></thead><tbody>
    <tr><th>Klasa rzeczywista: bieg</th><td class="ok"><b data-k="tp"></b><span>wykryte biegi (TP)</span></td><td class="err"><b data-k="fn"></b><span>przeoczenia (FN)</span></td></tr>
    <tr><th>Klasa rzeczywista: marsz</th><td class="err"><b data-k="fp"></b><span>fałszywe alarmy (FP)</span></td><td class="ok"><b data-k="tn"></b><span>poprawnie rozpoznane marsze (TN)</span></td></tr></tbody></table></div>`;
  const stats = Stats([['tpr', 'Czułość (TPR)', 'tpr'], ['fpr', 'Odsetek fałszywych alarmów (FPR)', 'fpr'], ['spec', 'Swoistość', 'fpr'], ['acc', 'Dokładność', 'accur'], ['prec', 'Precyzja', null], ['auc', 'Pole pod krzywą ROC (AUC)', 'auc']]);
  const chal = Challenge('praktyka-klasyfikator', R`Załóżmy, że ten sam schemat służy do badania przesiewowego, w którym nie wolno przeoczyć żadnego przypadku dodatniego. Dobierz cechy modelu, parametr $\lambda$ i próg decyzji tak, aby wykryć wszystkie $${NP}$ okna biegu przy co najwyżej $35$ fałszywych alarmach.`);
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
      q.label(S.thr, 0.985, [['predykcja: bieg →', 'b']], { dx: 8, size: 14 }); q.label(S.thr, 0.985, [['← predykcja: marsz', 'b']], { dx: -8, align: 'right', size: 14 });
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
    const errTxt = `Obecnie klasyfikator popełnia ${plN(c.fn, 'przeoczenie', 'przeoczenia', 'przeoczeń')} i ${plN(c.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}`;
    const cMsg = c.fn === 0 && c.fp <= 35 ? `Klasyfikator wykrywa wszystkie ${plN(NP, 'okno', 'okna', 'okien')} biegu (0 przeoczeń) i popełnia tylko ${plN(c.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')} (w limicie do 35).`
      : c.fn > 0 && c.fp > 35 ? `${errTxt} — trzeba wyeliminować wszystkie przeoczenia i zejść do co najwyżej 35 fałszywych alarmów.`
      : c.fn > 0 ? `${errTxt} — liczba fałszywych alarmów mieści się w limicie, ale nie wolno przeoczyć żadnego okna biegu.`
      : `Wszystkie ${plN(NP, 'okno', 'okna', 'okien')} biegu zostały wykryte (0 przeoczeń), ale liczba fałszywych alarmów wynosi ${c.fp}, a limit to co najwyżej 35.`;
    chal.set(c.fn === 0 && c.fp <= 35, cMsg);
    status.textContent = `Dla progu ${num(S.thr, 2)} model wykrywa ${c.tp} z ${NP} okien biegu i popełnia ${plN(c.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')} na ${plN(NN, 'okno', 'okna', 'okien')} marszu.`;
  }
  mC.onchange = v => { S.mi = v; draw(); }; lC.onchange = v => { S.lam = v; draw(); }; tS.oninput = v => { S.thr = v; draw(); };
  pH.pickable(x => { tS.set(Math.round(Math.max(0.01, Math.min(0.99, x)) * 100) / 100); });
  root._live = () => { const F = get(S.mi, S.lam), c = PM.confusion(F.p, YT, S.thr); return { thr: `$p_{\\text{próg}}=${tn(S.thr, 2)}$`, confm: `TP = ${c.tp}, FP = ${c.fp}, FN = ${c.fn}, TN = ${c.tn}`, tpr: `${c.tp} z ${NP}, czyli ${pct(c.tpr)}`, fpr: `${c.fp} z ${NN}, czyli ${pct(c.fpr)}; swoistość: ${pct(1 - c.fpr)}`,
    auc: `wybrany model: ${num(F.roc.auc, 4)}`, accur: `zbiór testowy: ${pct(c.acc)}`, ridgelam: `$\\lambda=${S.lam}$`, nsamp: `liczba okien treningowych: $n=${TR.length}$`, wcoef: `wagi cech: $${tv(F.w.slice(1), 3)}$`, icept: `$w_0=${tn(F.w[0], 3)}$` }; };

  // ---------- numerically stable sigmoid
  const sg = el('section', 'card pr-sig');
  sg.innerHTML = `<h3 class="pipe-h">Funkcja sigmoidalna odporna na przepełnienie</h3><div class="pr-sig-in"><div class="prose">${md(R`Wzór $\sigma(z)=\dfrac{1}{1+e^{-z}}$ wygląda bez zarzutu na papierze, ale w komputerowej arytmetyce zmiennoprzecinkowej potrafi zawieść. Największa skończona liczba zmiennoprzecinkowa podwójnej precyzji (<code>float64</code>) to około $1.8\cdot 10^{308}$, więc już $e^{710}$ daje nieskończoność. Gdy $z$ jest dużą liczbą ujemną, wyrażenie $e^{-z}$ przekracza ten zakres i dochodzi do przepełnienia (overflow).

Równoważna matematycznie postać $\sigma(z)=\dfrac{e^{z}}{1+e^{z}}$ rozwiązuje ten problem dla ujemnych $z$, ale ma dokładnie taką samą wadę dla dużych dodatnich $z$, gdzie prowadzi do ilorazu $\infty/\infty$, czyli wartości nieokreślonej (NaN).

**Rozwiązanie.** W praktycznej implementacji łączymy oba wzory: dla $z\ge 0$ stosujemy pierwszą postać, a dla $z<0$ drugą. Argument funkcji wykładniczej jest wtedy zawsze niedodatni, dzięki czemu przepełnienie nigdy nie występuje.

**Druga pułapka.** W binarnej entropii krzyżowej obliczamy $\ln\hat{p}$ oraz $\ln(1-\hat{p})$. Jeśli klasyfikator popełni błąd z niemal stuprocentową pewnością, $\hat{p}$ zaokrągli się do $0$ lub $1$, więc odpowiedni logarytm da $\ln 0=-\infty$. Aby zabezpieczyć przed tym obliczenia, przycinamy wartości $\hat{p}$ do przedziału $[10^{-15},\,1-10^{-15}]$ (a w bibliotekach takich jak PyTorch liczy się stratę bezpośrednio na podstawie $z$, np. funkcją <code>BCEWithLogitsLoss</code>).`)}</div><div class="pr-sig-demo"></div></div>`;
  const zS = Slider({ label: R`Kombinacja liniowa $z$`, aria: 'kombinacja liniowa z', min: -800, max: 800, step: 10, value: -800 });
  const zt = el('div', 'tblw'), demo = sg.querySelector('.pr-sig-demo'); demo.append(zS.el, zt);
  demo.append(el('p', 'note', 'Wartości obliczono w przeglądarce w tej samej arytmetyce podwójnej precyzji (IEEE 754), z której korzysta Python. W bibliotece NumPy przepełnienie wywołuje dodatkowo ostrzeżenie <code>RuntimeWarning: overflow encountered in exp</code>.'));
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
    { t: 'Zmiana progu decyzji', q: R`Wybierz model z jedną cechą („średnia”) i przesuwaj próg decyzji. **Zastanów się:** których błędów przybywa przy obniżaniu progu, a których przy jego podwyższaniu? Czy istnieje próg eliminujący jednocześnie oba rodzaje błędów?`,
      acts: [['Próg 0.5', () => setM(0, 0, 0.5)], ['Próg 0.2', () => setM(0, 0, 0.2)], ['Próg 0.8', () => setM(0, 0, 0.8)]],
      a: R`Przy progu $0.5$ klasyfikator wykrywa ${cA.tp} z ${NP} okien biegu i popełnia ${plN(cA.fp, 'fałszywy alarm', 'fałszywe alarmy', 'fałszywych alarmów')}. Obniżenie progu do $0.2$ zwiększa liczbę wykrytych biegów do ${cB.tp}, ale liczba fałszywych alarmów rośnie do ${cB.fp}. Podwyższenie progu do $0.8$ redukuje fałszywe alarmy do ${cC.fp}, zwiększając jednak liczbę przeoczeń do ${cC.fn}. Ponieważ rozkłady wyników obu klas zachodzą na siebie, żaden próg nie wyeliminuje obu rodzajów błędów jednocześnie — można jedynie kształtować ich wzajemną proporcję.` },
    { t: 'Dobór progu do zastosowania', q: R`Rozważ dwa zastosowania tego samego modelu: automatyczne uruchamianie rejestracji treningu w zegarku oraz badanie przesiewowe, w którym klasa dodatnia oznacza podejrzenie choroby. **Zastanów się:** w którą stronę należy przesunąć próg w każdym z tych przypadków?`,
      acts: [['Mało fałszywych alarmów', () => setM(0, 0, 0.8)], ['Wysoka czułość', () => setM(0, 0, 0.2)]],
      a: R`Zegarek uruchamiający rejestrację podczas zwykłego spaceru szybko irytuje użytkownika, więc warto ograniczyć fałszywe alarmy wyższym progiem, nawet kosztem opóźnionego wykrycia części biegów. W badaniu przesiewowym przeoczenie choroby ma znacznie poważniejsze konsekwencje niż skierowanie zdrowej osoby na badanie weryfikujące, dlatego obniża się próg, aby zapewnić wysoką czułość. Próg decyzji nie jest więc stałą cechą modelu, lecz wynika ze względnego kosztu obu typów błędów.` },
    { t: 'Krzywa ROC i porównywanie modeli', q: R`Przesuwaj próg i obserwuj położenie czarnego punktu na krzywej ROC, a następnie przełączaj zestawy cech modelu. **Zastanów się:** co zmienia się wraz z progiem, a co wraz z wyborem modelu? Który model wypada najlepiej niezależnie od progu?`,
      acts: MODELS.map((m, i) => [m.label, () => setM(i, 0, 0.5)]),
      a: R`Zmiana progu przesuwa wyłącznie punkt roboczy wzdłuż krzywej (obniżanie progu przesuwa go w górę i w prawo), natomiast sama krzywa pozostaje stała, ponieważ charakteryzuje zdolność dyskryminacyjną modelu. Im bliżej lewego górnego rogu przebiega krzywa, tym wyższa jakość klasyfikatora i większe pole pod nią. Wartości AUC wynoszą tu odpowiednio: ${aucs}. Pole AUC ma bezpośrednią interpretację probabilistyczną: jest prawdopodobieństwem, że losowo wybrane okno biegu otrzyma wyższy wynik niż losowo wybrane okno marszu. Ponieważ zależy wyłącznie od uporządkowania wyników, służy do porównywania modeli i doboru hiperparametrów jeszcze przed ustaleniem progu decyzji.` },
    { t: 'Współliniowe cechy w regresji logistycznej', q: R`Wybierz model z czterema cechami i porównaj wagi uzyskane bez regularyzacji oraz z karą $\lambda=0.01$. Odchylenie standardowe i rozstęp są silnie skorelowane (korelacja $0.93$). **Zastanów się:** jak zachowują się ich wagi i jak zmienia się pole AUC na zbiorze testowym?`,
      acts: [[R`Cztery cechy, $\lambda=0$`, () => setM(2, 0, 0.5)], [R`Cztery cechy, $\lambda=0.01$`, () => setM(2, 0.01, 0.5)], [R`Cztery cechy, $\lambda=1$`, () => setM(2, 1, 0.5)]],
      a: R`Bez regularyzacji wagi dwóch skorelowanych cech wynoszą $${tn(A0.w[1], 3)}$ oraz $${tn(A0.w[2], 3)}$ — są duże i mają przeciwne znaki, podobnie jak w wydłużonej dolinie z części 2. Ujemna waga sugerowałaby, że większy rozstęp przyspieszenia przemawia za marszem, co przeczy fizyce ruchu. Po wprowadzeniu kary $\lambda=0.01$ wartości wag zmniejszają się do $${tn(A1.w[1], 3)}$ i $${tn(A1.w[2], 3)}$, a pole AUC na zbiorze testowym rośnie z $${tn(A0.roc.auc, 4)}$ do $${tn(A1.roc.auc, 4)}$. Z kolei zbyt silna regularyzacja zeruje wagi cech i ściąga wszystkie przewidywane prawdopodobieństwa w stronę częstości klasy dodatniej w zbiorze treningowym (tutaj około $0.5$, bo klasy są zrównoważone): uporządkowanie próbek zmienia się niewiele, lecz przy stałym progu $0.5$ rośnie liczba błędów, co wymaga ponownego doboru progu.` },
    { t: 'Ograniczenia samej dokładności', q: R`W zbiorze testowym obie klasy są równie liczne. Załóżmy jednak, że podczas tygodnia noszenia zegarka spośród $1000$ okien tylko $50$ odpowiada biegowi. **Zastanów się:** jaką dokładność i jaką czułość osiągnie trywialny klasyfikator zwracający zawsze odpowiedź „marsz”?`,
      a: R`Dokładność wyniesie $950/1000=95\%$, mimo że czułość będzie równa $0\%$ — taki klasyfikator nie wykryje ani jednego biegu. Gdy klasy są niezbalansowane, co w danych medycznych jest regułą, sama dokładność odzwierciedla głównie udział klasy dominującej. Z tego powodu obok dokładności analizuje się macierz pomyłek oraz miary niezależne od proporcji klas: czułość, swoistość i pole AUC.` },
  ]);
  root.append(story, lab, el('h3', 'h-sec', 'Misje: najpierw spróbuj przewidzieć, potem poeksperymentuj'), missions, sg);
  draw(); drawZ();
  return { el: root };
}
