/* =====================================================================
   Contents page split into laboratories, routing (#topic, #topic-lab, #topic-test, #porownanie, #kod, #bledy, #ml,
   #praktyka, #praktyka-<part>, #mapa, #lab7, #lab8) and page chrome
   ===================================================================== */
(function () {
  const app = document.getElementById('app');
  const cache = {};
  const tex = s => mdi(s);
  const EXTRA = [
    { id: 'porownanie', title: 'Porównaj metody', tag: 'Podsumowanie', make: () => ComparePage(),
      menu: 'Cztery metody na jednej funkcji i z jednego punktu startowego: liczba kroków, koszt jednego kroku i sytuacje, w których każda z metod zawodzi.' },
    { id: 'kod', title: 'Jak zapisać algorytm w Pythonie?', tag: 'Implementacja', make: () => CodePage(),
      menu: 'Metoda spadku gradientu przeniesiona z opisu do programu: symbole i zmienne, opis i kod obok siebie, wykonanie wiersz po wierszu, test oraz typowe pomyłki.' },
    { id: 'bledy', title: 'Znajdź błąd', tag: 'Diagnozowanie', make: () => BugsPage(),
      menu: 'Pięć przebiegów wygenerowanych przez implementacje z typowymi błędami. Rozpoznaj przyczynę po kształcie trajektorii i wykresie kosztu.' },
    { id: 'ml', title: 'Jak zegarek uczy się odróżniać marsz od biegu?', tag: 'Uczenie maszynowe', make: () => MlPage(),
      menu: 'Ta sama metoda uczy modele. Prawdziwe dane z akcelerometru zegarka, klasyfikator o dwóch parametrach i gradient szacowany z małych paczek danych (mini-batch).' },
  ];
  const INTRO = { id: 'wstep', title: 'Zanim zaczniesz: jak szybko tętno wraca do normy?', short: 'Wstęp', tag: 'Wprowadzenie', make: () => IntroPage(),
    menu: 'Skąd bierze się „mapa kosztu” i po co gradient? Przykład z życia: jak szybko tętno wraca do normy po biegu. Dwa parametry modelu to dwie osie mapy, a błąd dopasowania to jej wysokość.',
    icon: '<path d="M10 62 H112 M14 66 V8"/><path class="a" d="M16 14 C30 44 52 50 108 52"/><circle class="p" cx="22" cy="24" r="3.5"/><circle class="p" cx="36" cy="40" r="3.5"/><circle class="p" cx="56" cy="46" r="3.5"/><circle class="p" cx="78" cy="52" r="3.5"/><circle class="p" cx="100" cy="50" r="3.5"/>' };
  const PARTS = { newton: ['newton-a', 'newton-b'] };   // a topic with two walkthroughs and two sets of missions
  /* the contents are divided into laboratories: 7 holds the introduction, the seven topics and the summary pages, 8 the practice page */
  const LAB = {
    7: { title: 'Jak działają metody optymalizacji', lead: 'Każdy algorytm jest najpierw rozpisany na konkretnych liczbach, a potem sprawdzany w eksperymentach: kiedy działa, a kiedy zawodzi.',
      sum: 'Wstęp, siedem tematów i cztery strony podsumowujące: gradient, spadek gradientu, metoda z momentem, dobór kroku, metoda Newtona, metoda Gaussa–Newtona i studium przypadku.' },
    8: { title: PRACTICE.title, lead: PRACTICE.lead,
      sum: 'Zaczniemy od wprowadzenia i przejdziemy przez pięć części na danych rzeczywistych — od niepewności parametrów i regularyzacji, przez mini-paczki i wiele minimów, aż po ocenę klasyfikatora — a całość zakończymy pytaniami kontrolnymi.' },
  };

  /* what the student has already done in a topic, read from the browser store */
  function progress(t) {
    const ids = PARTS[t.id] || [t.id], ws = ids.map(id => Store.get('w:' + id, null));
    const opened = ids.reduce((a, id) => a + Store.get('m:' + id, []).length, 0), totals = ids.map(id => Store.get('mt:' + id, null));
    const q = Store.get('q:' + t.id, null), first = q && Array.isArray(q.s) ? q.s.filter(a => a.ok && a.t === 1).length : 0, tried = !!(q && Array.isArray(q.s) && q.s.some(a => a.t || a.shown));
    const out = [];
    if (ws.some(Boolean)) { const full = ws.every(s => s && s.done); out.push([full ? 'full' : 'part', 'Krok po kroku: ' + (full ? 'ukończono' : 'w toku')]); }
    if (opened) { const all = totals.every(v => v !== null), n = totals.reduce((a, v) => a + (v || 0), 0); out.push([all && opened >= n ? 'full' : 'part', 'Misje: ' + opened + (all ? ' z ' + n : '')]); }
    if (tried) out.push([first === QUIZ[t.id].length ? 'full' : 'part', `Sprawdź się: ${first} z ${QUIZ[t.id].length}`]);
    return out.length ? `<div class="tprog">${out.map(([c, s]) => `<span class="${c}">${s}</span>`).join('')}</div>` : '';
  }
  function pprog(q) {   // progress chips of one part of the practice page
    if (q.id === 'pytania') { const s = Store.get('q:' + PRACTICE.id, null), n = QUIZ[PRACTICE.id].length; if (!s || !Array.isArray(s.s) || !s.s.some(a => a.t || a.shown)) return ''; const first = s.s.filter(a => a.ok && a.t === 1).length; return `<div class="tprog"><span class="${first === n ? 'full' : 'part'}">Sprawdź się: ${first} z ${n}</span></div>`; }
    const k = Store.get('m:' + PRACTICE.id + '-' + q.id, []).length, n = Store.get('mt:' + PRACTICE.id + '-' + q.id, null);
    return k ? `<div class="tprog"><span class="${n !== null && k >= n ? 'full' : 'part'}">Misje: ${k}${n !== null ? ' z ' + n : ''}</span></div>` : '';
  }
  /* Polish typography for texts that do not pass through md(): a one-letter word is tied to the next one with a no-break space */
  function tie(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && n.parentElement.closest('.katex, code, .code, script, style, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.nodeValue; if (s.length > 2 && / [aiouwzAIOUWZ] /.test(' ' + s)) n.nodeValue = s.replace(/(^|[\s(„])([aiouwzAIOUWZ]) +/g, '$1$2 '); }
  }
  function hint(host) {
    if (Store.get('hint-off', false)) return;
    const h = el('p', 'hint', '<span><b>Wskazówka:</b> kliknij dowolny symbol, nazwę wielkości lub opis osi wykresu, aby zobaczyć objaśnienie i bieżącą wartość. Z klawiatury: klawisz Tab, a potem Enter.</span><button type="button" class="btn sm link">Ukryj</button>');
    h.querySelector('button').addEventListener('click', () => { Store.set('hint-off', true); h.remove(); });
    host.append(h);
  }

  /* top bar: a switch between the two laboratories and the topics of the current one */
  function bar(cur, lab) {
    const b = el('header', 'bar'), item = (href, on, title, n, short) => `<a href="#${href}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''} title="${title}"><i>${n}</i><span>${short}</span></a>`;
    const items = lab === 8 ? PRACTICE.parts.map((q, j) => item(j ? `${PRACTICE.id}-${q.id}` : PRACTICE.id, cur === 'p:' + q.id, q.title, q.n || (j ? '?' : 0), q.tab)).join('')
      : item(INTRO.id, cur === INTRO.id, INTRO.title, 0, INTRO.short) + TOPICS.map(t => item(t.id, cur === t.id, t.title, t.n, t.short)).join('');
    b.innerHTML = `<div class="bar-in"><a class="brand" href="#menu" title="Podstawy Metod Komputerowych w Obliczeniach Inżynierskich"><b>PMK</b> | Optymalizacja</a>
      <nav class="nav" aria-label="Tematy laboratorium ${lab}"><span class="labsw" role="group" aria-label="Laboratorium">${[7, 8].map(n => `<a href="#lab${n}" class="${n === lab ? 'on' : ''}"${n === lab ? ' aria-current="true"' : ''} title="Laboratorium ${n}: ${LAB[n].title}">Lab ${n}</a>`).join('')}</span>${items}</nav><button type="button" class="btn sm gl-open">Słownik<span> symboli</span></button></div>`;
    b.querySelector('.gl-open').addEventListener('click', () => Gloss.open('__index', document.body));
    return b;
  }

  function menu() {
    const m = el('main');
    m.innerHTML = `
      <section class="hero">
        <div>
          <div class="eyebrow">Podstawy Metod Komputerowych w Obliczeniach Inżynierskich | Optymalizacja</div>
          <h1>Jak znaleźć minimum funkcji kosztu?</h1>
          <p class="lead">To interaktywne środowisko pomoże Ci samodzielnie opanować metody minimalizacji funkcji kosztu. W Laboratorium 7 poznasz działanie samych algorytmów na konkretnych przykładach liczbowych, a w Laboratorium 8 sprawdzisz na danych pomiarowych, co decyduje o jakości i przydatności dopasowanego modelu.</p>
        </div>
        <div class="how">
          <h2>Jak pracować z każdym tematem</h2>
          <ol>
            <li><span><strong>Krok po kroku.</strong> Jedna iteracja algorytmu rozpisana na konkretnych liczbach. W oznaczonych miejscach oblicz wynik samodzielnie.</span></li>
            <li><span><strong>Eksperymentuj.</strong> Zmieniaj parametry i wykonuj misje: najpierw spróbuj przewidzieć wynik, potem poeksperymentuj.</span></li>
            <li><span><strong>Sprawdź się.</strong> Kilka pytań z natychmiastową odpowiedzią na zakończenie tematu.</span></li>
            <li><span><strong>Pytaj o symbole.</strong> Kliknij dowolny symbol lub nazwę wielkości, aby zobaczyć, co oznacza, jak się ją oblicza i jaką ma teraz wartość.</span></li>
          </ol>
        </div>
      </section>
      <nav class="labs" aria-label="Laboratoria">${[7, 8].map(n => `
        <a class="labcard" href="#lab${n}"><span class="lab-n">Laboratorium ${n}</span><b>${LAB[n].title}</b><span>${LAB[n].sum}</span></a>`).join('')}
      </nav>
      <p class="maplink"><a class="btn sm" href="#mapa">Mapa powiązań</a><span>Zobacz na jednym schemacie, jak kolejne tematy obu laboratoriów wynikają z poprzednich i jakie pojęcie je ze sobą łączy.</span></p>
      <section class="labsec" id="lab7" aria-labelledby="lab7-h">
        <header class="lab-h"><span class="lab-n">Laboratorium 7</span><h2 id="lab7-h">${LAB[7].title}</h2><p>${LAB[7].lead}</p></header>
        <div class="idea"><b>Wspólna idea:</b> lokalnie zastąp funkcję prostszym modelem i przejdź do jego minimum.
          <span>model liniowy <i>→</i> metoda spadku gradientu</span><span>model kwadratowy <i>→</i> metoda Newtona</span><span>${tex(R`$H\approx J^{\top}J$`)} <i>→</i> metoda Gaussa–Newtona</span></div>
        <div class="topics"><article class="topic">
            <span class="topic-n">0</span><svg viewBox="0 0 120 72" aria-hidden="true">${INTRO.icon}</svg>
            <div><h3><a href="#${INTRO.id}">${INTRO.title}</a><span class="tag">${INTRO.tag}</span></h3><p>${INTRO.menu}</p>${Store.get('m:' + INTRO.id, []).length ? `<div class="tprog"><span class="${Store.get('m:' + INTRO.id, []).length >= (Store.get('mt:' + INTRO.id, 99)) ? 'full' : 'part'}">Misje: ${Store.get('m:' + INTRO.id, []).length} z ${Store.get('mt:' + INTRO.id, 4)}</span></div>` : ''}</div>
            <div class="topic-foot"><a class="btn pri sm" href="#${INTRO.id}">Zacznij tutaj</a></div>
          </article>${TOPICS.map(t => `
          <article class="topic">
            <span class="topic-n">${t.n}</span><svg viewBox="0 0 120 72" aria-hidden="true">${t.icon}</svg>
            <div><h3><a href="#${t.id}">${t.title}</a><span class="tag">${t.task}</span></h3><p>${tex(t.menu)}</p>${progress(t)}</div>
            <div class="topic-foot"><a class="btn pri sm" href="#${t.id}">Krok po kroku</a><a class="btn sm" href="#${t.id}-lab">Eksperymentuj</a><a class="btn sm" href="#${t.id}-test">Sprawdź się</a></div>
          </article>`).join('')}
        </div>
        <h3 class="h-sec extras-h">Na zakończenie</h3>
        <div class="extras">${EXTRA.map(x => `
          <article class="xcard"><div><h4><a href="#${x.id}">${x.title}</a><span class="tag">${x.tag}</span></h4><p>${x.menu}</p>${x.id === 'bledy' && Store.get('bugs', null) ? `<div class="tprog"><span class="part">Rozpoznane: ${Store.get('bugs').s.filter(a => a.ok).length} z ${Store.get('bugs').s.length}</span></div>` : ''}</div><a class="btn sm" href="#${x.id}">Otwórz</a></article>`).join('')}
        </div>
      </section>
      <section class="labsec" id="lab8" aria-labelledby="lab8-h">
        <header class="lab-h"><span class="lab-n">Laboratorium 8</span><h2 id="lab8-h">${LAB[8].title}</h2><p>${LAB[8].lead}</p></header>
        <div class="idea"><b>Wspólna myśl:</b> samo znalezienie minimum nie kończy jeszcze zadania, bo wynik trzeba rzetelnie ocenić.
          <span>Jak duża jest niepewność?</span><span>Czy dane wyznaczają parametry?</span><span>Czy to minimum globalne?</span><span>Jak ocenić decyzje modelu?</span></div>
        <div class="topics">${PRACTICE.parts.filter(q => q.icon).map((q, j) => { const href = j ? `#${PRACTICE.id}-${q.id}` : '#' + PRACTICE.id; return `
          <article class="topic">
            <span class="topic-n">${q.n || 0}</span><svg viewBox="0 0 120 72" aria-hidden="true">${q.icon}</svg>
            <div><h3><a href="${href}">${q.title}</a><span class="tag">${q.tab}</span></h3><p>${q.menu}</p>${pprog(q)}</div>
            <div class="topic-foot"><a class="btn pri sm" href="${href}">${j ? 'Otwórz' : 'Zacznij tutaj'}</a></div>
          </article>`; }).join('')}
        </div>
        <h3 class="h-sec extras-h">Na zakończenie</h3>
        <div class="extras duo">
          <article class="xcard"><div><h4><a href="#${PRACTICE.id}-pytania">Sprawdź się</a><span class="tag">Pytania</span></h4><p>${prPart('pytania').menu}</p>${pprog(prPart('pytania'))}</div><a class="btn sm" href="#${PRACTICE.id}-pytania">Otwórz</a></article>
          <article class="xcard"><div><h4><a href="#mapa">Mapa powiązań</a><span class="tag">Orientacja</span></h4><p>Wszystkie tematy obu laboratoriów zebraliśmy na jednym schemacie. Gdy klikniesz wybrany temat, zobaczysz, na jakich zagadnieniach się opiera i do których prowadzi dalej.</p></div><a class="btn sm" href="#mapa">Otwórz</a></article>
        </div>
      </section>
      <p class="clear">Postęp (ukończone kroki, otwarte odpowiedzi do misji i wyniki pytań) jest zapisywany wyłącznie w tej przeglądarce i nigdzie nie jest wysyłany. <button type="button" class="btn sm link">Wyczyść postęp</button></p>`;
    const clr = m.querySelector('.clear button');
    clr.addEventListener('click', () => {
      if (clr.dataset.arm) { Store.clear(); location.hash = '#menu'; location.reload(); return; }
      clr.dataset.arm = '1'; clr.textContent = 'Na pewno? Kliknij ponownie, aby usunąć zapisany postęp';
      setTimeout(() => { delete clr.dataset.arm; clr.textContent = 'Wyczyść postęp'; }, 6000);
    });
    return m;
  }

  function topic(t, tab) {
    const m = el('main'), i = TOPICS.indexOf(t), prev = TOPICS[i - 1], next = TOPICS[i + 1];
    m.dataset.ctx = t.id;
    const head = el('div');
    head.innerHTML = `<div class="thead"><h1>${t.title}</h1><div class="crumb"><a href="#lab7">← Spis treści</a><span>Laboratorium 7</span><span>Temat ${t.n} z ${TOPICS.length}</span><span class="tag">${t.task}</span></div></div>
      <nav class="tabs" aria-label="Części tematu">${[['walk', '', 'Krok po kroku'], ['lab', '-lab', 'Eksperymentuj'], ['test', '-test', 'Sprawdź się']].map(([k, suf, label]) => `<a href="#${t.id}${suf}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
    hint(head);
    const key = t.id + ':' + tab;
    if (!cache[key]) cache[key] = tab === 'walk' ? t.walk() : tab === 'lab' ? t.lab() : QuizPage(t.id);
    const pager = el('nav', 'pager'); pager.setAttribute('aria-label', 'Sąsiednie tematy');
    pager.innerHTML = (prev ? `<a class="btn" href="#${prev.id}">← ${prev.n}. ${prev.title}</a>` : `<a class="btn" href="#${INTRO.id}">← ${INTRO.title}</a>`) +
      (tab === 'walk' ? `<a class="btn pri" href="#${t.id}-lab">Dalej: eksperymenty →</a>` : tab === 'lab' ? `<a class="btn pri" href="#${t.id}-test">Dalej: sprawdź się →</a>`
        : next ? `<a class="btn pri" href="#${next.id}">Dalej: ${next.n}. ${next.title} →</a>` : `<a class="btn pri" href="#${EXTRA[0].id}">Dalej: ${EXTRA[0].title} →</a>`);
    m.append(head, cache[key].el, pager);
    return m;
  }

  function extra(x) {
    const m = el('main'), i = EXTRA.indexOf(x), prev = EXTRA[i - 1], next = EXTRA[i + 1], last = TOPICS[TOPICS.length - 1], first = TOPICS[0];
    m.dataset.ctx = x.id;
    const head = el('div');
    head.innerHTML = `<div class="thead xhead"><h1>${x.title}</h1><div class="crumb"><a href="#lab7">← Spis treści</a><span>Laboratorium 7</span><span class="tag">${x.tag}</span></div></div>`;
    hint(head);
    if (!cache[x.id]) cache[x.id] = x.make();
    const pager = el('nav', 'pager'); pager.setAttribute('aria-label', 'Sąsiednie strony');
    pager.innerHTML = x === INTRO ? `<a class="btn" href="#lab7">← Spis treści</a><a class="btn pri" href="#${first.id}">Dalej: ${first.n}. ${first.title} →</a>`
      : (prev ? `<a class="btn" href="#${prev.id}">← ${prev.title}</a>` : `<a class="btn" href="#${last.id}">← ${last.n}. ${last.title}</a>`) +
      (next ? `<a class="btn pri" href="#${next.id}">Dalej: ${next.title} →</a>` : `<a class="btn pri" href="#${PRACTICE.id}">Dalej: Laboratorium 8 →</a>`);
    m.append(head, cache[x.id].el, pager);
    return m;
  }

  function practice(pid) {   // one page in several parts, each with its own address; the parts are listed in the top bar
    const parts = PRACTICE.parts, i = Math.max(0, parts.findIndex(q => q.id === pid)), p = parts[i], prev = parts[i - 1], next = parts[i + 1], count = parts.filter(q => q.n).length;
    const m = el('main'); m.dataset.ctx = PRACTICE.id;
    const head = el('div');
    head.innerHTML = `<div class="thead xhead"><h1>${PRACTICE.title}</h1><div class="crumb"><a href="#lab8">← Spis treści</a><span>Laboratorium 8</span><span>${p.n ? `Część ${p.n} z ${count}` : p.tab}</span></div></div>`;
    hint(head);
    const key = PRACTICE.id + ':' + p.id, name = q => (q.n ? q.n + '. ' : '') + q.title;
    if (!cache[key]) cache[key] = p.make();
    const pager = el('nav', 'pager'); pager.setAttribute('aria-label', 'Sąsiednie części');
    pager.innerHTML = (prev ? `<a class="btn" href="#${PRACTICE.id}${i > 1 ? '-' + prev.id : ''}">← ${name(prev)}</a>` : `<a class="btn" href="#lab8">← Spis treści</a>`) +
      (next ? `<a class="btn pri" href="#${PRACTICE.id}-${next.id}">Dalej: ${name(next)} →</a>` : `<a class="btn pri" href="#lab8">Wróć do spisu treści</a>`);
    m.append(head, cache[key].el, pager);
    return { m, p, i };
  }

  function mapPage() {   // rebuilt on every visit, so that the progress marks are current
    const m = el('main'); m.dataset.ctx = 'mapa';
    const head = el('div');
    head.innerHTML = `<div class="thead xhead"><h1>Mapa powiązań: jak kolejne tematy opierają się na poprzednich</h1><div class="crumb"><a href="#menu">← Spis treści</a><span>Laboratoria 7 i 8</span><span class="tag">Orientacja</span></div></div>`;
    const pager = el('nav', 'pager'); pager.setAttribute('aria-label', 'Dalej');
    pager.innerHTML = `<a class="btn" href="#menu">← Spis treści</a><a class="btn pri" href="#${PRACTICE.id}">Laboratorium 8: wprowadzenie →</a>`;
    m.append(head, MapPage().el, pager);
    return m;
  }

  function route() {
    stopAll();
    const h = decodeURIComponent(location.hash.slice(1)), suf = (h.match(/-(lab|test)$/) || [])[1], id = h.replace(/-(lab|test)$/, ''), t = TOPICS.find(x => x.id === id), x = [INTRO, ...EXTRA].find(e => e.id === h);
    const pr = h === PRACTICE.id || h.startsWith(PRACTICE.id + '-') ? practice(h.slice(PRACTICE.id.length + 1)) : null, jump = h === 'lab7' ? 7 : h === 'lab8' ? 8 : 0;
    const lab = t || x ? 7 : pr ? 8 : jump || Store.get('lab', 7);   // the bar lists the topics of the laboratory being read; other pages keep the last one
    if (lab !== Store.get('lab', 7)) Store.set('lab', lab);
    const page = t ? topic(t, suf || 'walk') : x ? extra(x) : pr ? pr.m : h === 'mapa' ? mapPage() : menu();
    const foot = el('footer', '', 'Materiały do przedmiotu Podstawy Metod Komputerowych w Obliczeniach Inżynierskich, AGH. Strona działa bez połączenia z internetem. Obliczenia są wykonywane w przeglądarce w arytmetyce podwójnej precyzji; zaokrąglane są wyłącznie wyświetlane liczby.');
    app.replaceChildren(bar(t ? t.id : x ? x.id : pr ? 'p:' + pr.p.id : '', lab), page, foot);
    tie(app);
    document.title = (t ? `${t.n}. ${t.title} | ` : x ? `${x.title} | ` : pr ? `${pr.p.title} | ` : h === 'mapa' ? 'Mapa powiązań | ' : jump ? `Laboratorium ${jump} | ` : '') + 'PMK | Optymalizacja';
    const sec = jump && document.getElementById('lab' + jump);
    if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function boot() {
    readColors();
    window.addEventListener('hashchange', route);
    route();
    const again = () => PLOTS.forEach(p => { if (p.el.isConnected) p.render(); });
    if (document.fonts && document.fonts.load) {
      Promise.all(['500 12px "Source Sans 3"', '600 14px "Source Sans 3"', '15px KaTeX_Main', 'italic 15px KaTeX_Math'].map(f => document.fonts.load(f, 'x₀∇α'))).then(again, again);
      document.fonts.ready.then(again);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
