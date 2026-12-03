/* =====================================================================
   How the topics build on one another: one list of nodes and links (TREE) used by
   - the page "Mapa powiązań" (#mapa): a clickable diagram of the whole site,
   - the box "Powiązania" at the top of every part of "Optymalizacja w praktyce".
   A link names the idea two pages share, so that a new topic is met as a continuation of a known one.
   ===================================================================== */
const TREE = {
  nodes: [   // x, y: centre in the 1170 x 600 drawing; href: page; what: one sentence on what is learned there
    { id: 'wstep', x: 300, y: 50, lab: ['Wstęp', 'krzywa tętna, mapa kosztu'], what: 'Model z parametrami, reszty i funkcja kosztu; każda para parametrów to jeden punkt mapy.' },
    { id: 'gradient', x: 600, y: 50, lab: ['1. Gradient', 'różnice skończone'], what: 'Skąd wziąć gradient: pochodne cząstkowe przybliżone różnicami centralnymi.' },
    { id: 'moment', x: 300, y: 170, lab: ['3. Metoda z momentem', 'pamięć kroków'], what: 'Jak przyspieszyć zejście w wąskiej dolinie dzięki buforowi prędkości.' },
    { id: 'spadek', x: 600, y: 170, lab: ['2. Spadek gradientu', 'krok i uwarunkowanie'], what: 'Krok w kierunku przeciwnym do gradientu, granica stabilności i wpływ współczynnika uwarunkowania na liczbę kroków.' },
    { id: 'armijo', x: 900, y: 170, lab: ['4. Dobór kroku', 'warunek Armijo'], what: 'Długość kroku dobierana w każdej iteracji tak, aby koszt dostatecznie malał.' },
    { id: 'ml', x: 150, y: 290, lab: ['Uczenie maszynowe', 'marsz czy bieg?'], href: '#ml', what: 'Regresja logistyczna na danych z zegarka i gradient szacowany z paczki danych.' },
    { id: 'newton', x: 480, y: 290, lab: ['5. Metoda Newtona', 'krzywizna i hesjan'], what: 'Krok oparty na modelu kwadratowym: zbieżność kwadratowa blisko minimum i pułapki funkcji niewypukłych.' },
    { id: 'gauss-newton', x: 770, y: 290, lab: ['6. Gauss–Newton', 'reszty i jakobian'], what: 'Dopasowanie modelu nieliniowego: hesjan przybliżony macierzą zbudowaną z jakobianu reszt.' },
    { id: 'pk', x: 1040, y: 290, lab: ['7. Farmakokinetyka', 'studium przypadku'], what: 'Trzy metody na danych klinicznych: stężenie leku, trzy parametry, okres półtrwania.' },
    { id: 'p-klasyfikator', x: 150, y: 420, lab: ['Ocena klasyfikatora', 'próg, ROC, AUC'], what: 'Dwa rodzaje błędów, macierz pomyłek i ocena modelu niezależna od progu decyzji.' },
    { id: 'p-regularyzacja', x: 560, y: 420, lab: ['Regularyzacja', 'regresja grzbietowa'], what: 'Współliniowe cechy, regularyzacja grzbietowa i wybór siły kary na danych walidacyjnych.' },
    { id: 'p-niepewnosc', x: 960, y: 420, lab: ['Niepewność', 'parametrów dopasowania'], what: 'Gotowe funkcje dopasowujące i odpowiedź na pytanie, na ile można ufać wynikowi.' },
    { id: 'p-minima', x: 130, y: 540, lab: ['Wiele minimów', 'strategia wielu startów'], what: 'Minima lokalne i globalne, losowe punkty startowe i ograniczenia pudełkowe.' },
    { id: 'p-paczki', x: 430, y: 540, lab: ['Mini-paczki', 'epoka i tasowanie'], what: 'Stochastyczny spadek gradientu na mini-paczkach: paczka, epoka, tasowanie i szum gradientu.' },
  ],
  links: [   // [from, to, shared idea in two or three words, one sentence]
    ['wstep', 'gradient', 'mapa kosztu', 'Skoro koszt jest powierzchnią nad płaszczyzną parametrów, potrzebny jest sposób, by zmierzyć jej nachylenie.'],
    ['gradient', 'spadek', 'kierunek kroku', 'Gradient wskazuje kierunek wzrostu, więc krok wykonuje się w stronę przeciwną.'],
    ['spadek', 'moment', 'wąska dolina', 'Duży współczynnik uwarunkowania spowalnia spadek gradientu; pamięć poprzednich kroków tłumi przeskoki w poprzek doliny.'],
    ['spadek', 'armijo', 'długość kroku', 'Zamiast zgadywać współczynnik uczenia, można go dobierać w każdym kroku.'],
    ['spadek', 'newton', 'krzywizna', 'Model liniowy funkcji zostaje zastąpiony kwadratowym: krok uwzględnia krzywiznę, a nie tylko nachylenie.'],
    ['newton', 'gauss-newton', 'przybliżenie hesjanu', 'W zadaniu najmniejszych kwadratów hesjan można przybliżyć iloczynem transponowanego jakobianu reszt i samego jakobianu.'],
    ['gauss-newton', 'pk', 'dopasowanie modelu', 'Ta sama metoda na danych klinicznych, z trzema parametrami zamiast dwóch.'],
    ['spadek', 'ml', 'ten sam krok', 'Uczenie modelu to minimalizacja kosztu tym samym krokiem; gradient szacuje się z paczki danych.'],
    ['gauss-newton', 'p-niepewnosc', 'ta sama macierz', 'Macierz, która wyznaczała krok metody Gaussa–Newtona, po odwróceniu daje niepewność parametrów. W gotowych funkcjach dopasowujących działa ta sama metoda, uzupełniona o tłumienie.'],
    ['wstep', 'p-niepewnosc', 'ta sama krzywa', 'Krzywa powrotu tętna ze wstępu, tym razem na zmierzonych danych i z pytaniem o wiarygodność wyniku.', true],
    ['pk', 'p-niepewnosc', 'parametr z niepewnością', 'Okres półtrwania leku też jest dopasowanym parametrem: bez niepewności nie da się porównywać pacjentów.'],
    ['spadek', 'p-regularyzacja', 'współczynnik uwarunkowania', 'Długa dolina kosztu, która spowalniała spadek gradientu, powstaje tu ze współliniowych cech; kara ją zaokrągla.'],
    ['gauss-newton', 'p-regularyzacja', 'λ na przekątnej', 'Tłumienie Levenberga–Marquardta i regularyzacja grzbietowa to ten sam zabieg: dodanie λ do przekątnej macierzy układu.'],
    ['p-niepewnosc', 'p-regularyzacja', 'płaska dolina', 'Silnie skorelowane oszacowania parametrów i współliniowe cechy to dwa oblicza tej samej płaskiej doliny kosztu.'],
    ['ml', 'p-paczki', 'mini-paczki', 'Gradient z paczki danych, poznany na modelu o dwóch parametrach, tutaj rozłożony na epoki i sprawdzony na tysiącach pomiarów.'],
    ['p-regularyzacja', 'p-paczki', 'te same dane', 'Współliniowe cechy z poprzedniej części sprawiają, że spadek z pełnym gradientem jest na tych danych bardzo powolny.'],
    ['newton', 'p-minima', 'funkcja niewypukła', 'Funkcja z dwiema dolinami pokazała, że wynik zależy od punktu startowego; tutaj dolin jest ponad dwadzieścia.'],
    ['p-paczki', 'p-minima', 'szum gradientu', 'Szum paczek wytrąca punkt z płytkich dolin: przy wielu minimach wada staje się zaletą.'],
    ['ml', 'p-klasyfikator', 'ten sam klasyfikator', 'Model ze strony o uczeniu maszynowym, oceniany wnikliwiej: nie tylko na podstawie dokładności.'],
    ['p-regularyzacja', 'p-klasyfikator', 'kara L2', 'Współliniowe cechy destabilizują wagi klasyfikatora tak samo jak współczynniki regresji; zaradza temu ta sama kara.'],
  ],
};
const treeNode = id => TREE.nodes.find(n => n.id === id);
const treeHref = n => n.href || (n.id.startsWith('p-') ? `#${PRACTICE.id}-${n.id.slice(2)}` : '#' + n.id);
const treeName = n => n.lab[0].replace(/^\d\. /, '') + (n.id.startsWith('p-') ? '' : /^\d/.test(n.lab[0]) ? ` (temat ${n.lab[0][0]})` : '');

/* box at the top of a part: what it builds on and where it leads */
function prLinks(root, part) {
  const id = 'p-' + part, item = (l, other) => `<li><a href="${treeHref(treeNode(other))}">${treeName(treeNode(other))}</a><b>${l[2]}</b><span>${l[3]}</span></li>`;
  const from = TREE.links.filter(l => l[1] === id), to = TREE.links.filter(l => l[0] === id);
  const c = el('section', 'card pr-links');
  c.innerHTML = `<div><h3 class="card-h">Na czym to się opiera</h3><ul>${from.map(l => item(l, l[0])).join('')}</ul></div>
    <div><h3 class="card-h">Dokąd to prowadzi</h3>${to.length ? `<ul>${to.map(l => item(l, l[1])).join('')}</ul>` : '<p class="note">To ostatni etap tej ścieżki. Następnym krokiem są modele o wielu parametrach, takie jak sieci neuronowe, uczone i oceniane dokładnie tymi samymi metodami.</p>'}
      <p class="pr-maplink"><a href="#mapa">Mapa powiązań wszystkich tematów →</a></p></div>`;
  root.append(c);
}
/* attribution of the measured data used in parts 1-3 */
const prSource = (what, how) => `<p class="note"><strong>Dane rzeczywiste.</strong> ${what} Źródło: Chabert, C., Mongin, D., Hermand, E., Collado, A., Hue, O. (2022). <em>Cardiorespiratory measurement from graded cycloergometer exercise testing</em> (wersja 1.0.0). PhysioNet. <a href="https://doi.org/10.13026/2qs3-kh43" rel="noopener">https://doi.org/10.13026/2qs3-kh43</a>. Licencja ODC-By 1.0. ${how}</p>`;

/* ---------- the map page ---------- */
function MapPage() {
  const W = 190, H = 62, root = el('div', 'tmap');
  const done = n => { const t = n.id.startsWith('p-') ? Store.get('m:' + PRACTICE.id + '-' + n.id.slice(2), []).length : n.id === 'ml' || n.id === 'wstep' ? Store.get('m:' + n.id, []).length : (Store.get('w:' + n.id, null) || Store.get('w:' + n.id + '-a', null)); return !!t; };
  const edge = l => {   // straight segment between the borders of two boxes
    const a = treeNode(l[0]), b = treeNode(l[1]), dx = b.x - a.x, dy = b.y - a.y, s = 1 / Math.max(Math.abs(dx) / (W / 2 + 5), Math.abs(dy) / (H / 2 + 5));
    return { x1: a.x + dx * s, y1: a.y + dy * s, x2: b.x - dx * s, y2: b.y - dy * s, mx: a.x + dx * (Math.abs(dy) > 200 ? 0.74 : 0.5), my: a.y + dy * (Math.abs(dy) > 200 ? 0.74 : 0.5) + (Math.abs(dy) < 1 ? -9 : 4) };   // long links are labelled near their end, clear of the row they pass
  };
  const svg = `<svg viewBox="0 0 1170 600" role="group" aria-label="Mapa powiązań tematów"><defs><marker id="tm-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>
    ${TREE.links.map((l, i) => { if (l[4]) return ''; const e = edge(l); return `<line class="tm-e" data-i="${i}" x1="${e.x1.toFixed(1)}" y1="${e.y1.toFixed(1)}" x2="${e.x2.toFixed(1)}" y2="${e.y2.toFixed(1)}" marker-end="url(#tm-a)"/>`; }).join('')}
    ${TREE.nodes.map(n => `<g class="tm-n${n.id.startsWith('p-') ? ' pr' : ''}" data-id="${n.id}" tabindex="0" role="button" aria-label="${n.lab.join(': ')}"><rect x="${n.x - W / 2}" y="${n.y - H / 2}" width="${W}" height="${H}" rx="8"/><text class="t1" x="${n.x}" y="${n.y - 4}">${n.lab[0]}</text><text class="t2" x="${n.x}" y="${n.y + 15}">${n.lab[1]}</text>${done(n) ? `<text class="ok" x="${n.x + W / 2 - 13}" y="${n.y - H / 2 + 16}">✓</text>` : ''}</g>`).join('')}
    ${TREE.links.map((l, i) => { if (l[4]) return ''; const e = edge(l); return `<text class="tm-l" data-i="${i}" x="${e.mx.toFixed(1)}" y="${e.my.toFixed(1)}">${l[2]}</text>`; }).join('')}</svg>`;
  root.innerHTML = `<div class="prose">${md(R`Tematy obu laboratoriów nie są osobnymi rozdziałami: każdy korzysta z pojęć wprowadzonych wcześniej. Mapa pokazuje te zależności. Strzałka prowadzi od tematu, który pojęcie wprowadza, do tematu, który je wykorzystuje, a podpis nazywa wspólną ideę. **Kliknij temat**, aby zobaczyć, na czym się opiera i dokąd prowadzi.`)}</div>
    <div class="tmap-grid"><div class="card tmap-draw"><div class="tmap-scroll">${svg}</div>${legend([['ring', C.line2, 'Laboratorium 7: metody'], ['sq', C.greenT2, 'Laboratorium 8: optymalizacja w praktyce'], ['sq', C.green, 'wybrany temat'], ['line', C.green, 'jego powiązania, z nazwą wspólnej idei']])}<p class="note">Znak ✓ oznacza temat, który został już rozpoczęty w tej przeglądarce. Powiązanie wstępu z niepewnością parametrów nie jest narysowane, aby nie przecinać rysunku; widać je w opisie obu tematów. Na wąskim ekranie mapę można przesuwać w poziomie.</p></div><aside class="card tmap-side" aria-live="polite"></aside></div>`;
  const side = root.querySelector('.tmap-side'), nodes = [...root.querySelectorAll('.tm-n')], edges = [...root.querySelectorAll('.tm-e, .tm-l')];
  function pick(id) {
    const n = treeNode(id), from = TREE.links.filter(l => l[1] === id), to = TREE.links.filter(l => l[0] === id), near = new Set([id, ...from.map(l => l[0]), ...to.map(l => l[1])]);
    nodes.forEach(g => { g.classList.toggle('on', g.dataset.id === id); g.classList.toggle('near', near.has(g.dataset.id) && g.dataset.id !== id); g.classList.toggle('far', !near.has(g.dataset.id)); });
    edges.forEach(g => { const l = TREE.links[+g.dataset.i]; g.classList.toggle('on', l[0] === id || l[1] === id); });
    const li = (l, other) => `<li><button type="button" class="btn sm link" data-go="${other}">${treeName(treeNode(other))}</button><b>${l[2]}</b><span>${l[3]}</span></li>`;
    side.innerHTML = `<h3 class="tmap-t">${n.lab[0]}</h3><p>${n.what}</p><a class="btn pri sm" href="${treeHref(n)}">Otwórz ten temat</a>
      <h4 class="card-h">Na czym się opiera</h4>${from.length ? `<ul>${from.map(l => li(l, l[0])).join('')}</ul>` : '<p class="note">To punkt wyjścia: nie wymaga wcześniejszych tematów.</p>'}
      <h4 class="card-h">Dokąd prowadzi</h4>${to.length ? `<ul>${to.map(l => li(l, l[1])).join('')}</ul>` : '<p class="note">To końcowe ogniwo ścieżki na tej stronie.</p>'}`;
    side.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => pick(b.dataset.go)));
    Store.set('map-node', id);
  }
  nodes.forEach(g => { g.addEventListener('click', () => pick(g.dataset.id)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.id); } }); });
  pick(treeNode(Store.get('map-node', 'spadek')) ? Store.get('map-node', 'spadek') : 'spadek');
  return { el: root };
}
