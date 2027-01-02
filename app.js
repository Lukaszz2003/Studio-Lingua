import { read, write, shuffle, progress, pickSet, record, global, day, streak, hash, dueIds } from './storage.js';
import { loadBank, speak, correct } from './api.js';
const $ = s => document.querySelector(s), app = $('#app');
const LANGS = { en: 'Angielski', it: 'Włoski', es: 'Hiszpański' }, LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
let { lang, level } = read('last', { lang: 'en', level: 'a1' }), set = null, ticket = 0, mode = 'all', game = false;
const mark = v => { if (history.state?.v !== v) history.pushState({ v }, ''); };
const key = (l = lang) => `${l}:${level}`;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const btn = (text, onclick, className = '') => el('button', { textContent: text, onclick, className });
const view = (...nodes) => { const inner = who() && !nodes.some(n => n.className === 'hero'); const draw = () => { app.replaceChildren(...(inner ? [btn('← Wstecz', () => history.back(), 'goback')] : []), ...nodes); globalThis.scrollTo?.(0, 0); }; document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches ? document.startViewTransition(draw) : draw(); };
const who = () => (global('users') || []).find(u => u.id === global('user'));
const chip = () => { document.body.classList.toggle('locked', !who()); $('#who').textContent = who()?.name || 'Zaloguj'; };
const ART = {
  en: '<path pathLength="1" d="M2 92H138M28 92V30h18v62M94 92V30h18v62M28 30l9-18 9 18M94 30l9-18 9 18M46 42h48M46 50h48M2 80Q20 72 28 40M138 80Q120 72 112 40M46 50Q70 100 94 50M34 92V76q3-7 6 0v16M100 92V76q3-7 6 0v16M2 106q12-7 24 0t24 0t24 0t24 0t24 0t18 0"/>',
  it: '<path pathLength="1" d="M8 108H134M12 108V40Q45 14 88 22L92 36l12 2 4 16 18 6v48M12 62q58-20 114 2M12 85q58-16 114 1M20 56v-9q5-7 10 0v7M40 52v-10q5-7 10 0v9M62 51v-10q5-7 10 0v10M20 80v-10q5-7 10 0v8M40 76v-10q5-7 10 0v9M62 75v-10q5-7 10 0v10M86 77V67q5-7 10 0v12M20 108V94q5-8 10 0v14M40 108V93q5-8 10 0v15M62 108V92q5-8 10 0v16M86 108V93q5-8 10 0v15M108 108V95q5-8 10 0v13"/>',
  es: '<path pathLength="1" d="M4 108H136M10 108V48h120v60M10 56h120M48 48V30h44v18M46 30l24-14 24 14M58 108V76q12-20 24 0v32M32 108V80q8-14 16 0v28M92 108V80q8-14 16 0v28M15 108V80h11v28M114 108V80h11v28M29 56v52M54 56v52M86 56v52M111 56v52M20 48v-8M120 48v-8M58 48V36M82 48V36M70 16v-8"/>' };
const PLACE = { en: 'Londyn', it: 'Rzym', es: 'Madryt' }, HELLO = { en: 'Hello!', it: 'Ciao!', es: '¡Hola!' };
const art = id => el('span', { className: 'art', innerHTML: `<svg viewBox="0 0 140 120" aria-hidden="true"><filter id="crayon" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5"/></filter><g filter="url(#crayon)"><g class="wax">${ART[id]}</g><g class="lead" transform="translate(1.2 .8)">${ART[id]}</g></g></svg>` });
const PLANE = '<svg viewBox="-24 -16 52 32"><path d="M-22 -14L26 0L-22 14L-12 0ZM-12 0H26"/></svg>';
const MAP = '<svg viewBox="0 0 900 230" aria-hidden="true"><path id="route" d="M60 80C200 -10 300 220 450 140S700 10 840 170"/><circle cx="60" cy="80" r="8"/><circle cx="450" cy="140" r="8"/><circle cx="840" cy="170" r="8"/><text x="28" y="118">Londyn</text><text x="424" y="182">Rzym</text><text x="800" y="212">Madryt</text><g class="plane"><path d="M-22 -14L26 0L-22 14L-12 0ZM-12 0H26"/></g></svg>';
const fly = n => { for (let k = 0; k < n; k++) { const p = document.createElement('span'); p.className = 'fly'; p.innerHTML = PLANE; p.style.top = `${20 + Math.random() * 60}vh`; p.style.animationDelay = `${k * 0.18}s`; document.body.append(p); setTimeout(() => p.remove(), 3500); } };
const flight = map => {
  let shown = false;
  const step = time => {
    if (map.isConnected) {
      shown = true;
      const route = map.querySelector('#route'), d = (time / 10000 % 1) * route.getTotalLength();
      const p = route.getPointAtLength(d), q = route.getPointAtLength(d + 2);
      map.querySelector('.plane').setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI})`);
    } else if (shown) return;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return map;
};
const ICONS = {
  ear: 'M10 36V30a22 22 0 0 1 44 0v6M10 36h9v18h-9ZM45 36h9v18h-9Z',
  book: 'M32 16Q20 8 6 12v40q14-4 26 4 12-8 26-4V12q-14-4-26 4v40',
  bus: 'M8 10h48v40H8ZM8 28h48M14 16h10v7H14ZM28 16h10v7H28ZM42 16h8v7h-8ZM14 34h12v8H14ZM34 34h16v8H34ZM18 50a4 4 0 1 0 .1 0M46 50a4 4 0 1 0 .1 0',
  cup: 'M12 26h34v14q-4 14-17 14T12 40ZM46 30q12 0 10 8t-12 6M6 58h46M22 8q6 6 0 12M34 8q6 6 0 12',
  pizza: 'M6 16q26-14 52 0L32 60ZM10 22q22-10 44 0M24 28a4 4 0 1 0 .1 0M40 28a4 4 0 1 0 .1 0M32 40a4 4 0 1 0 .1 0',
  scooter: 'M14 40a9 9 0 1 0 .1 0M50 40a9 9 0 1 0 .1 0M23 49h18L48 20h-9M14 40q4-14 20-10l4 19M10 28h16',
  fan: 'M32 56L6 28Q32 2 58 28ZM32 56L18 19M32 56V14M32 56l14-37M14 36q18-14 36 0',
  sun: 'M32 20a12 12 0 1 0 .1 0M32 4v9M32 51v9M4 32h9M51 32h9M12 12l7 7M45 45l7 7M52 12l-7 7M19 45l-7 7',
  case: 'M8 20h48v36H8ZM23 20v-9h18v9M20 20v36M44 20v36',
  grid: 'M22 6h20v52H22ZM6 22h52v20H6Z',
  stamps: 'M8 8h32v36H8ZM24 20h32v36H24ZM32 30h16v16H32Z',
  plane: 'M6 14L60 32L6 50L18 32ZM18 32H60',
  compass: 'M32 6a26 26 0 1 0 .1 0M42 22L36 36L22 42L28 28ZM32 6v5M32 53v5M6 32h5M53 32h5',
  test: 'M16 12h32v46H16ZM25 12V7h14v5M22 27l4 4 7-8M37 29h6M22 43l4 4 7-8M37 45h6',
  blocks: 'M5 14h24v17H5ZM35 10l23 4-3 17-23-4ZM17 39h27v17H17ZM12 23h10M41 19l10 2M24 48h13',
  pencil: 'M6 10h34v24H22l-9 8v-8H6ZM14 19h18M14 26h11M54 16l7 7-25 27-11 4 4-11ZM48 23l7 7' };
const crayon = name => el('span', { className: 'ico', innerHTML: `<svg viewBox="0 0 64 64" aria-hidden="true"><filter id="wax-${name}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2"/></filter><g filter="url(#wax-${name})"><path pathLength="1" d="${ICONS[name]}"/></g></svg>` });
const box = (className, ...kids) => el('div', { className }, ...kids);
const text = (tag, t, className = '') => el(tag, { textContent: t, className });
const tile = (value, label) => box('tile', text('strong', value), text('span', label));
const meter = (value, max) => el('progress', { value, max: max || 1 });

async function overview() {
  return Promise.all(Object.keys(LANGS).map(async id => {
    const bank = await loadBank(id, level), p = progress(key(id));
    return { id, bank, done: bank.filter(q => p.mastered.includes(q.id)).length, weak: bank.filter(q => p.weak.includes(q.id)) };
  }));
}
async function home() {
  if (!who()) return profile();
  mark('home'); const t = ++ticket; set = null; document.body.dataset.lang = lang;
  const data = await overview(); if (t !== ticket) return;
  const today = read('days', {})[day()] || 0, goal = who()?.goal || 15, s = read('stats', { n: 0, ok: 0 });
  const ring = text('i', `${today}/${goal}`, 'ring'); ring.style.setProperty('--p', Math.min(100, 100 * today / goal));
  const go = (m, label, cls) => btn(label, () => { mode = m; cls === 'type' && !['pairs', 'cross', 'bag', 'read'].includes(m) ? picker(m) : start(); }, cls);
  const hero = box('hero', box('', text('h1', `${HELLO[lang]} ${who()?.name || ''}`), text('p', 'Ucz się po trochu, ale codziennie. Wybierz język i zacznij.'), go('all', `Ćwicz: ${LANGS[lang].toLowerCase()} ${level.toUpperCase()}`, 'primary')), box('goal', ring, text('strong', 'Zadania na dziś'), text('span', today >= goal ? 'Cel wykonany! Licznik wyzeruje się jutro.' : `Zostało: ${goal - today}. Licznik zeruje się codziennie.`)));
  const cards = data.map(({ id, bank, done, weak }) => {
    const c = btn('', () => { mode = 'all'; choose(id, level); start(); }, 'card'); c.dataset.lang = id; c.disabled = !bank.length;
    c.append(art(id), text('strong', LANGS[id]), text('span', `${PLACE[id]}: opanowane ${done} z ${bank.length}, do powtórki ${weak.length}`), meter(done, bank.length));
    return c;
  });
  const types = [['all', 'compass', 'Mieszany zestaw', 'Wszystko po trochu'], ['choice', 'test', 'Test', 'Wybierz jedną z czterech'], ['order', 'blocks', 'Rozsypanki', 'Ułóż zdanie ze słów'], ['type', 'pencil', 'Tłumaczenia', 'Wpisz słowo'], ['listen', 'ear', 'Ze słuchu', 'Zapisz, co słyszysz'], ['read', 'book', 'Czytanie', 'Tekst i pytania'], ['hang', 'plane', 'Uratuj samolocik', 'Odgadnij słowo'], ['pairs', 'stamps', 'Pary', 'Połącz słowa ze znaczków'], ['cross', 'grid', 'Krzyżówka', 'Wpisz słowa w kratki'], ['bag', 'case', 'Walizka', 'Spakuj słowa na temat']]
    .map(([m, icon, name, info]) => { const c = go(m, '', 'type'); c.append(crayon(icon), text('strong', name), text('span', info)); return c; });
  const tasks = [[today >= goal, `Odpowiedz dziś na ${goal} zadań (${today}/${goal})`], [read('history', []).some(h => h.d === day()), 'Ukończ dziś jeden zestaw zadań (gry liczą się tylko do celu)'], [streak() >= 3, `Ucz się 3 dni z rzędu (${Math.min(3, streak())}/3)`]]
    .map(([ok, label]) => text('li', label, ok ? 'done' : ''));
  const section = (id, title, ...kids) => el('section', { id }, text('h2', title), ...kids);
  const saved = read('resume', null);
  const due = dueIds(key()), pool = data.find(x => x.id === lang).bank.filter(q => due.includes(q.id)).slice(0, 10);
  if (pool.length) hero.firstChild.append(btn(`Powtórka na dziś (${pool.length})`, () => { mode = 'all'; mark('play'); start(pool); }));
  if (saved?.i) hero.firstChild.append(btn(`Dokończ zestaw (${saved.i} z ${saved.ids.length})`, () => resume()));
  view(hero, section('jezyki', 'Języki', box('cards', ...cards)), flight(el('div', { className: 'map', innerHTML: MAP })), section('cwiczenia', 'Ćwiczenia', text('h3', 'Zadania'), box('tiles', ...types.slice(0, 6)), text('h3', 'Gry'), box('tiles games', ...types.slice(6))),
    section('zadania', 'Cel dnia', el('ul', { className: 'panel tasks' }, ...tasks), box('tiles', tile(streak(), 'dni z rzędu'), tile(s.n, 'odpowiedzi'), tile(s.n ? Math.round(100 * s.ok / s.n) + '%' : '0%', 'trafność'), tile(read('done', read('history', []).length), 'ukończone zestawy'))));
}
function page(kind) {
  mark(kind); ++ticket; set = null;
  const P = { terms: ['Regulamin Studio Lingua', [
    '1. Studio Lingua to bezpłatna aplikacja do nauki języka angielskiego, włoskiego i hiszpańskiego.',
    '2. Aby korzystać z ćwiczeń, należy utworzyć profil, podając imię lub pseudonim i PIN.',
    '3. Profil i postępy są zapisane tylko w przeglądarce użytkownika. Wyczyszczenie jej danych usuwa je, a zapomnianego PIN-u nie można odzyskać.',
    '4. Zadania mogą zawierać błędy i nie zastępują kursu ani nauczyciela. Aplikacja nie gwarantuje określonych wyników nauki.',
    '5. Nie wolno zakłócać działania strony ani kopiować jej treści do celów komercyjnych bez zgody autora.',
    '6. Błędy i uwagi można zgłaszać na adres e-mail podany w stopce. Regulamin może być zmieniany, a aktualna wersja jest zawsze na tej stronie.']],
    privacy: ['Polityka prywatności', [
    'Autor aplikacji nie zbiera na własnym serwerze imion, PIN-ów ani postępów. Zostają one w pamięci Twojej przeglądarki.',
    'Profil możesz w każdej chwili usunąć, a postępy zapisać do pliku w zakładce Profil.',
    'Czcionki są pobierane z Google Fonts. Stronę udostępnia GitHub Pages. Usługi te mogą otrzymywać dane techniczne, np. adres IP.',
    'Wymowa korzysta z głosów przeglądarki, które mogą działać online.',
    'Aplikacja nie używa reklam ani narzędzi analitycznych.',
    'W sprawach prywatności napisz na adres e-mail podany w stopce.']] }[kind];
  view(text('h1', P[0]), ...P[1].map(t => text('p', t)));
}
const jump = id => async () => { await home(); setTimeout(() => $('#' + id)?.scrollIntoView({ behavior: 'smooth' }), 300); };
// paszport: 6 miast na język, pieczątka za 8 zestawów z wynikiem min. 70%
const CITY = { en: ['Londyn', 'Liverpool', 'Manchester', 'Edynburg', 'Oxford', 'Cambridge'], it: ['Rzym', 'Florencja', 'Mediolan', 'Wenecja', 'Neapol', 'Werona'], es: ['Madryt', 'Barcelona', 'Walencja', 'Sewilla', 'Grenada', 'Toledo'] };
const SIGHT = {
  Londyn: 'M8 56h48M14 56V26h8v30M42 56V26h8v30M14 26l4-8 4 8M42 26l4-8 4 8M22 34h20M22 40q10 14 20 0',
  Liverpool: 'M8 56h48M18 56V28h28v28M24 28V16h16v12M32 16V8M29 22a3 3 0 1 0 .1 0M24 56V42h6v14M34 56V42h6v14',
  Manchester: 'M6 56h52M10 56V34l12 8v-8l12 8v-8l12 8v14M48 42V14h6v42M50 12q4-8 10-6',
  Edynburg: 'M6 56q14-22 26-22t26 22M18 38V22h6v5h5v-5h6v5h5v-5h6v16M30 38v-8h4v8',
  Oxford: 'M14 56V32h36v24M20 32q12-26 24 0M32 12V6M22 56V42M32 56V42M42 56V42M10 56h44',
  Cambridge: 'M4 40h56M4 40v14M60 40v14M10 54q22-22 44 0M14 40v-8M26 40v-8M38 40v-8M50 40v-8M12 32h40',
  Rzym: 'M8 56h48M10 56V24q18-14 36-6l2 10 8 4v24M10 34q22-8 44 2M10 45q22-6 44 1M18 56v-6q3-5 6 0v6M30 56v-7q3-5 6 0v7M42 56v-6q3-5 6 0v6',
  Florencja: 'M10 56h44M16 56V36h32v20M18 36q0-22 14-24 14 2 14 24M32 12V6M24 36q2-16 8-24M40 36q-2-16-8-24',
  Mediolan: 'M6 56h52M10 56V36l22-18 22 18v20M10 36V24M20 28V16M32 18V6M44 28V16M54 36V24M28 56V44q4-8 8 0v12',
  Wenecja: 'M4 46q10 10 30 8t26-16q-8 8-22 8T4 46M30 46L22 10M52 26V8M49 12h6M6 58q8-5 14 0t14 0t14 0t12 0',
  Neapol: 'M4 54L24 20l8 8 8-8 20 34M28 16q-6-6 2-10M36 16q8-4 4-12M4 58q14-5 28 0t28 0',
  Werona: 'M8 56h48M12 56V12h40v44M22 26q10-12 20 0v8H22ZM18 38h28M22 38v8M30 38v8M38 38v8M18 46h28',
  Madryt: 'M6 56h52M10 56V24h44v32M10 30h44M22 24v-8l10-6 10 6v8M26 56V42q6-10 12 0v14M15 56V42q3-5 6 0v14M43 56V42q3-5 6 0v14',
  Barcelona: 'M8 56h48M14 56V30q4-22 8 0v26M26 56V20q6-24 12 0v36M42 56V30q4-22 8 0v26M18 14V8M32 6V2M46 14V8',
  Walencja: 'M4 52q28 8 56 0M8 50q4-32 32-34t20 30q-6-18-24-16T20 50M30 30v22M42 30v22',
  Sewilla: 'M12 56h40M24 56V22h16v34M27 22v-8h10v8M30 14V6h4v8M28 32h8M28 42h8',
  Grenada: 'M6 56h52M10 56V22h14v34M40 56V28h14v28M10 22v-5h4v5h3v-5h4v5h3M24 38h16v18M28 56V48q4-8 8 0v8',
  Toledo: 'M4 56h56M10 56V34h30v22M40 56V20h12v36M40 20l6-14 6 14M16 34v-8h6v8M28 34v-8h6v8M20 56V46h8v10' };
const passedSets = (l, lv) => {
  const done = Object.entries(read('sets', {})).filter(([, s]) => s.i >= s.ids.length && s.ok >= s.ids.length * .7).map(([k]) => k);
  return [...new Set([...read('passed', []), ...done])].filter(k => k.startsWith(`${l}:${lv}:`)).length;
};
const visaDate = (l, lv) => {
  const visas = read('visas', {}), k = `${l}:${lv}`;
  if (!visas[k] && passedSets(l, lv) >= 8) { visas[k] = day(); write('visas', visas); }
  return visas[k];
};
function passportBook() {
  const root = box('pass'), inner = box('pass-in'), tabs = box('pass-tabs'), grid = box('pass-grid'), info = box('pass-info');
  info.ariaLive = 'polite';
  const show = l => {
    root.dataset.lang = l;
    const count = LEVELS.map(lv => passedSets(l, lv)), dates = LEVELS.map(lv => visaDate(l, lv)), next = dates.findIndex(d => !d);
    const about = i => info.replaceChildren(text('strong', `${CITY[l][i]}, ${LEVELS[i].toUpperCase()}`),
      text('span', dates[i] ? `Pieczątka zdobyta ${dates[i].split('-').reverse().join('.')}` : `Zestawy z wynikiem min. 70%: ${Math.min(count[i], 8)} z 8`), meter(dates[i] ? 8 : count[i], 8));
    tabs.replaceChildren(...Object.entries(LANGS).map(([id, name]) => { const b = btn(name, () => show(id)); b.dataset.lang = id; b.ariaPressed = String(id === l); return b; }));
    grid.replaceChildren(...LEVELS.map((lv, i) => {
      const b = btn('', () => about(i), `stamp ${dates[i] ? 'on' : i === next ? 'next' : ''}`);
      b.ariaLabel = `${CITY[l][i]}, poziom ${lv.toUpperCase()}${dates[i] ? ', zdobyte' : ''}`;
      b.append(text('small', lv.toUpperCase()), el('span', { innerHTML: `<svg viewBox="0 0 64 62" aria-hidden="true"><path d="${SIGHT[CITY[l][i]]}"/></svg>` }), text('b', CITY[l][i]));
      return b;
    }));
    about(next < 0 ? 5 : next);
  };
  show(lang);
  inner.append(text('h2', 'Paszport podróżnika'), text('p', `wydany dla: ${who().name}`), tabs, grid, info);
  root.append(inner);
  return root;
}
// dziennik odpowiedzi: dzień -> ćwiczenie -> [dobre, błędne]
const KINDS = { choice: 'Test', order: 'Rozsypanki', type: 'Tłumaczenia', listen: 'Słuch', read: 'Czytanie', hang: 'Samolocik', pairs: 'Pary', cross: 'Krzyżówka', bag: 'Walizka' };
function log(kind, ok, n = 1) {
  const all = read('log', {}), d = all[day()] || {}, [good, bad] = d[kind] || [0, 0];
  d[kind] = [good + (ok ? n : 0), bad + (ok ? 0 : n)]; all[day()] = d;
  write('log', Object.fromEntries(Object.entries(all).sort().slice(-30)));
}
function chart3d() {
  const data = read('log', {}), week = [6, 5, 4, 3, 2, 1, 0].map(i => day(i)), root = box('chart3d'), scene = box('scene3d'), tabs = box('modes');
  const sum = pairs => pairs.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]);
  const show = byDay => {
    const groups = byDay ? week.map(d => [d.slice(8) + '.' + d.slice(5, 7), sum(Object.values(data[d] || {}))]) : Object.entries(KINDS).map(([k, name]) => [name, sum(week.map(d => data[d]?.[k] || [0, 0]))]);
    const top = Math.max(1, ...groups.flatMap(g => g[1]));
    scene.replaceChildren(...groups.map(([name, [good, bad]]) => {
      const bar = (n, cls) => { const i = el('i', { className: cls }, text('b', n)); i.style.height = `${Math.max(3, 150 * n / top)}px`; return i; };
      const g = box('group', box('bars', bar(good, 'good'), bar(bad, 'bad')), text('span', name));
      g.ariaLabel = `${name}: dobrze ${good}, błędnie ${bad}`; g.role = 'img'; return g;
    }));
    tabs.replaceChildren(...[['Według ćwiczeń', false], ['Według dni', true]].map(([t, v]) => btn(t, () => show(v), v === byDay ? 'primary' : '')));
  };
  show(false);
  root.append(tabs, box('legend', text('span', 'Dobrze', 'good'), text('span', 'Błędnie', 'bad')), scene);
  return root;
}
async function statsView() {
  if (!who()) return profile();
  mark('stats'); const t = ++ticket; set = null; const data = await overview(); if (t !== ticket) return;
  const mistakes = () => all.filter(x => x.weak.length).map(({ id, lv, weak }) => box('panel', text('h3', `${LANGS[id]} ${lv.toUpperCase()}: ${weak.length} do powtórki`),
    ...weak.map(q => el('details', {}, text('summary', q.q), text('p', `Poprawnie: ${q.options[q.answer].split('|')[0]}. ${q.why}`))),
    btn('Powtórz te pytania', () => { mode = 'all'; choose(id, lv); start(weak.slice(0, 15)); }, 'primary')));
  const all = await Promise.all(Object.keys(LANGS).flatMap(id => LEVELS.map(async lv => {
    const weakIds = progress(`${id}:${lv}`).weak;
    return { id, lv, weak: weakIds.length ? (await loadBank(id, lv)).filter(q => weakIds.includes(q.id)) : [] };
  })));
  if (t !== ticket) return;
  const history = read('history', []).slice(-10).reverse().map(h => text('li', `${h.d.split('-').reverse().join('.')}: ${LANGS[h.lang]} ${h.level.toUpperCase()}, wynik ${h.ok}/${h.n}`));
  view(text('h1', 'Twoje postępy'), passportBook(), text('h2', 'Ostatnie 7 dni'), chart3d(),
    text('h2', `Opanowanie, poziom ${level.toUpperCase()}`), ...data.map(x => box('', text('span', `${LANGS[x.id]}: ${x.done} z ${x.bank.length}`), meter(x.done, x.bank.length))),
    text('h2', 'Błędy'), ...(all.some(x => x.weak.length) ? mistakes() : [text('p', 'Nie masz teraz błędów do powtórki.')]),
    text('h2', 'Ostatnie zestawy'), history.length ? el('ul', {}, ...history) : text('p', 'Ukończ pierwszy zestaw, a pojawi się tutaj.'));
}
function enter(id) { global('user', id); ({ lang, level } = read('last', { lang: 'en', level: 'a1' })); choose(lang, level); chip(); home(); }
function profile() {
  if (who()) mark('profile'); else history.replaceState({ v: 'home' }, '');
  ++ticket; set = null; const users = global('users') || [], me = who(), msg = text('p', '', 'msg');
  if (me) {
    const goal = el('select', { ariaLabel: 'Cel dzienny' }, ...[15, 30, 45].map(n => new Option(`${n} odpowiedzi dziennie`, n))); goal.value = me.goal;
    goal.onchange = () => global('users', users.map(u => u.id === me.id ? { ...u, goal: +goal.value } : u));
    return view(text('h1', me.name), box('panel', text('h3', 'Cel dzienny'), goal), btn('Zobacz postępy', statsView, 'primary'), btn('Wyloguj', () => enter(null)), dataPanel(me));
  }
  const name = el('input', { placeholder: 'Imię', ariaLabel: 'Imię', maxLength: 24 }), pin = el('input', { placeholder: 'PIN (min. 4 znaki)', ariaLabel: 'PIN', type: 'password' });
  const submit = async create => {
    const n = name.value.trim(), found = users.find(u => u.name.toLowerCase() === n.toLowerCase());
    if (!n || pin.value.length < 4) return msg.textContent = 'Wpisz imię i PIN z co najmniej 4 znakami.';
    if (create && found) return msg.textContent = 'Taki profil już istnieje. Zaloguj się.';
    if (create) { const id = Date.now().toString(36); global('users', [...users, { id, name: n, goal: 15, pin: await hash(id + pin.value) }]); return enter(id); }
    if (!found || found.pin !== await hash(found.id + pin.value)) return msg.textContent = found ? 'Nieprawidłowy PIN.' : 'Nie ma takiego profilu pod tym adresem strony. Kliknij „Utwórz profil”.';
    enter(found.id);
  };
  pin.onkeydown = e => { if (e.key === 'Enter') submit(false); };
  view(text('h1', 'Witaj w Studio Lingua'), text('p', 'Aby korzystać z aplikacji, zaloguj się lub utwórz profil.', 'help'), text('p', 'Profil zapisuje postępy tylko w tej przeglądarce. PIN nie zabezpiecza danych przed osobą z dostępem do komputera, więc nie używaj PIN-u z banku ani telefonu.'),
    box('panel', name, pin, btn('Zaloguj', () => submit(false), 'primary'), btn('Utwórz profil', () => submit(true)), msg));
}
const keysFor = id => Object.keys(localStorage).filter(k => k.startsWith(`sl:u:${id}:`));
function dataPanel(me) {
  const prefix = `sl:u:${me.id}:`, info = text('p', '', 'msg');
  const save = () => {
    const data = Object.fromEntries(keysFor(me.id).map(k => [k.slice(prefix.length), localStorage.getItem(k)]));
    const link = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ app: 'studio-lingua', data })], { type: 'application/json' })), download: 'studio-lingua-postepy.json' });
    link.click(); URL.revokeObjectURL(link.href);
  };
  const file = el('input', { type: 'file', accept: '.json', ariaLabel: 'Plik z postępami' });
  file.onchange = async () => {
    try {
      const { app: from, data } = JSON.parse(await file.files[0].text());
      if (from !== 'studio-lingua') throw 0;
      const entries = Object.entries(data).filter(([, v]) => typeof v === 'string' && JSON.parse(v) !== null);
      if (!confirm('Zastąpić obecne postępy tego profilu danymi z pliku?')) return;
      keysFor(me.id).forEach(k => localStorage.removeItem(k));
      entries.forEach(([k, v]) => localStorage.setItem(prefix + k, v));
      enter(me.id);
    } catch { info.textContent = 'Nie udało się wczytać tego pliku.'; }
  };
  const remove = () => {
    if (!confirm(`Usunąć profil „${me.name}” i wszystkie jego postępy? Tego nie da się cofnąć.`)) return;
    keysFor(me.id).forEach(k => localStorage.removeItem(k));
    global('users', (global('users') || []).filter(u => u.id !== me.id));
    enter(null);
  };
  return box('panel', text('h3', 'Twoje dane'), btn('Zapisz postępy do pliku', save), text('p', 'Wczytaj postępy z pliku:'), file, btn('Usuń profil', remove), info);
}
const DECOR = { en: ['bus', 'cup'], it: ['pizza', 'scooter'], es: ['fan', 'sun'] };
const banner = () => box('scene', art(lang), box('tags', text('span', LANGS[lang], 'tag'), text('span', `Poziom ${level.toUpperCase()}`, 'tag level'), text('small', PLACE[lang])), box('decor', ...DECOR[lang].map(crayon)));
// numerowane zestawy
async function picker(m, open) {
  mark('play'); const t = ++ticket; set = null; mode = m;
  const bank = (await loadBank(lang, level)).filter(q => m === 'all' || (m === 'listen' ? q.type === 'type' || q.type === 'order' : (q.type || 'choice') === (m === 'hang' ? 'type' : m)));
  if (t !== ticket) return;
  const count = Math.ceil(bank.length / 10), saved = read('sets', {});
  const sets = Array.from({ length: count }, (_, n) => {
    const list = bank.slice(Math.floor(n * bank.length / count), Math.floor((n + 1) * bank.length / count)).map(q => m === 'hang' || m === 'listen' ? { ...q, [m]: true } : q);
    const key = `${lang}:${level}:${m}:${n + 1}`, st = saved[key], state = !st ? 'new' : st.i >= st.ids.length ? 'done' : 'open';
    const play = () => state === 'open' ? resume(st) : (set = { list, i: 0, ok: 0, streak: 0, missed: [], key }, question());
    const info = state === 'done' ? `Wynik: ${st.ok} z ${st.ids.length}` : state === 'open' ? `Zrobione: ${st.i} z ${st.ids.length}` : `Zadań: ${list.length}`;
    const card = box(`ticket ${state}`, text('small', state === 'done' ? '✓ Ukończony' : state === 'open' ? 'W trakcie' : 'Nowy'), text('strong', n + 1), text('span', info),
      btn({ new: 'Start', open: 'Kontynuuj', done: 'Powtórz' }[state], play, state === 'done' ? '' : 'primary'));
    return { card, state, play };
  });
  if (open && sets[open - 1]) return sets[open - 1].play();
  const track = box('track', ...sets.map(x => x.card));
  const center = (n, behavior = 'smooth') => { const c = sets[n].card; track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior }); };
  const slide = dir => track.scrollBy({ left: dir * track.clientWidth * .8, behavior: 'smooth' });
  const arrow = (label, dir, name) => { const b = btn(label, () => slide(dir), 'arrow'); b.ariaLabel = name; return b; };
  const dots = box('dots', ...sets.map((x, n) => { const b = btn(n + 1, () => center(n), `dot ${x.state}`); b.ariaLabel = `Pokaż zestaw ${n + 1}`; return b; }));
  const done = sets.filter(x => x.state === 'done').length;
  view(banner(), text('h2', 'Wybierz zestaw'), text('p', `Ukończone: ${done} z ${count}`), meter(done, count),
    box('carousel', arrow('‹', -1, 'Poprzednie zestawy'), track, arrow('›', 1, 'Następne zestawy')), dots);
  setTimeout(() => center(Math.max(0, sets.findIndex(x => x.state !== 'done')), 'auto'), 120);
}
const leave = () => {
  if (game && !confirm('Przerwać grę? Jej stan nie zostanie zapisany.')) return false;
  if (!game && set && (set.i || set.touched) && !confirm('Przerwać zestaw? Dokończysz go później na stronie Start.')) return false;
  game = false; return true;
};
const keep = i => {
  if (!i) return;
  const st = { lang, level, mode, key: set.key, ids: set.list.map(q => q.id), hang: !!set.list[0].hang, listen: !!set.list[0].listen, i, ok: set.ok, streak: set.streak, missed: set.missed.map(q => q.id) };
  write('resume', i < st.ids.length ? st : null);
  if (set.key && i >= st.ids.length && set.ok >= st.ids.length * .7) { write('passed', [...new Set([...read('passed', []), set.key])]); visaDate(lang, level); }
  if (set.key) write('sets', { ...read('sets', {}), [set.key]: st });
};
async function resume(state) {
  const r = state || read('resume', null); choose(r.lang, r.level); mode = r.mode; mark('play');
  const byId = new Map((await loadBank(r.lang, r.level)).map(q => [q.id, r.hang || r.listen ? { ...q, hang: r.hang, listen: r.listen } : q]));
  const list = r.ids.map(id => byId.get(id)).filter(Boolean);
  if (list.length !== r.ids.length) { write('resume', null); return home(); }
  set = { key: r.key, list, i: r.i, ok: r.ok, streak: r.streak, missed: list.filter(q => r.missed.includes(q.id)) };
  r.i < list.length ? question() : summary();
}
function choose(l, v) { lang = l; level = v; $('#lang').value = l; $('#level').value = v; write('last', { lang, level }); document.body.dataset.lang = l; }

async function pairs() {
  mark('play'); const t = ++ticket; set = null; game = false;
  const words = shuffle((await loadBank(lang, level)).filter(q => q.type === 'type')).slice(0, 6); if (t !== ticket) return;
  if (words.length < 4) return view(text('h2', 'Za mało słów na tym poziomie'), btn('Wróć na start', home, 'primary'));
  let open = [], found = 0, moves = 0, busy = false;
  const info = text('p', `Pary: 0 z ${words.length}. Ruchy: 0.`, 'lives'), end = box('modes');
  const deck = shuffle(words.flatMap(q => [{ id: q.id, label: q.q.split(': ').pop() }, { id: q.id, label: (q.art ? q.art + (q.art.endsWith('’') ? '' : ' ') : '') + q.options[0].split('/')[0], target: true }]));
  const cards = deck.map((c, n) => {
    const b = btn('', () => {
      if (busy || b.classList.contains('up')) return;
      b.classList.add('up'); game = true; b.ariaLabel = c.label; open.push({ b, c, n }); if (c.target) speak(c.label, lang);
      if (open.length < 2) return;
      moves++; const [x, y] = open;
      if (x.c.id === y.c.id) {
        open = []; found++; log('pairs', true); x.b.classList.add('done'); y.b.classList.add('done');
        const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + 1 });
        if (found === words.length) { game = false; fly(10); end.append(btn('Jeszcze raz', pairs, 'primary'), btn('Wróć na start', home)); }
      } else {
        busy = true; log('pairs', false);
        setTimeout(() => { [x, y].forEach(o => { o.b.classList.remove('up'); o.b.ariaLabel = `Karta ${o.n + 1}`; }); open = []; busy = false; }, 1100);
      }
      info.textContent = found === words.length ? `Wszystkie pary znalezione! Ruchy: ${moves}.` : `Pary: ${found} z ${words.length}. Ruchy: ${moves}.`;
    }, 'memo');
    b.ariaLabel = `Karta ${n + 1}`;
    b.append(el('span', { className: 'face front', innerHTML: PLANE, ariaHidden: 'true' }), text('span', c.label, c.target ? 'face back target' : 'face back'));
    b.style.animationDelay = `${n * 0.05}s`;
    return b;
  });
  view(banner(), text('h2', 'Znajdź pary'), text('p', 'Odkrywaj po dwa znaczki i łącz polskie słowo z tłumaczeniem. Zapamiętuj, gdzie leżą karty.', 'help'), info, box('board', ...cards), end);
}
const bare = c => c.normalize('NFD')[0].toUpperCase();
function layout(words) {
  let best = null;
  for (let attempt = 0; attempt < 150; attempt++) {
    const cells = new Map(), placed = [], at = (x, y) => cells.get(`${x},${y}`);
    let box4 = [0, 0, 0, 0];
    const fits = (w, x, y, dx, dy) => {
      const n = w.word.length, b = [Math.min(box4[0], x), Math.min(box4[1], y), Math.max(box4[2], x + dx * (n - 1)), Math.max(box4[3], y + dy * (n - 1))];
      if (b[2] - b[0] > 9 || at(x - dx, y - dy) || at(x + dx * n, y + dy * n)) return false;
      let crossings = 0;
      for (let i = 0; i < n; i++) {
        const cx = x + dx * i, cy = y + dy * i, c = at(cx, cy);
        if (c) { if (bare(c.letter) !== bare(w.word[i]) || c[dx ? 'across' : 'down']) return false; crossings++; }
        else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return false;
      }
      return crossings > 0 || !placed.length ? b : false;
    };
    const put = (w, x, y, dx, dy, b) => {
      box4 = b;
      [...w.word].forEach((letter, i) => { const k = `${x + dx * i},${y + dy * i}`, c = cells.get(k) || { letter }; c[dx ? 'across' : 'down'] = true; cells.set(k, c); });
      placed.push({ ...w, x, y, dx, dy });
    };
    for (const w of shuffle(words)) {
      if (placed.length === 7) break;
      if (!placed.length) { if (w.word.length <= 10) put(w, 0, 0, 1, 0, [0, 0, w.word.length - 1, 0]); continue; }
      const options = [];
      for (const [key, c] of cells) {
        const [x, y] = key.split(',').map(Number), dx = c.across ? 0 : 1, dy = 1 - dx;
        if (c.across && c.down) continue;
        [...w.word].forEach((l, i) => { if (bare(l) === bare(c.letter)) { const b = fits(w, x - dx * i, y - dy * i, dx, dy); if (b) options.push([w, x - dx * i, y - dy * i, dx, dy, b]); } });
      }
      if (options.length) put(...shuffle(options)[0]);
    }
    if (!best || placed.length > best.placed.length) best = { placed, cells, box: box4 };
  }
  return best;
}
async function crossword() {
  mark('play'); const t = ++ticket; set = null; game = false; let revealed = false;
  const words = (await loadBank(lang, level)).filter(q => q.type === 'type')
    .map(q => ({ clue: q.q.split(': ').pop(), word: q.options[0].split('/')[0] })).filter(w => /^\p{L}{3,10}$/u.test(w.word));
  if (t !== ticket) return;
  if (words.length < 4) return view(text('h2', 'Za mało słów na tym poziomie'), btn('Wróć na start', home, 'primary'));
  const { placed, cells, box: [left, top, right, bottom] } = layout(words);
  placed.sort((a, b) => a.y - b.y || a.x - b.x);
  const numbers = new Map(); placed.forEach(w => { const k = `${w.x},${w.y}`; if (!numbers.has(k)) numbers.set(k, numbers.size + 1); });
  const inputs = new Map(), grid = box('cross'), info = text('p', '', 'lives');
  let current = placed[0], done = false;
  const keysOf = w => [...w.word].map((_, i) => `${w.x + w.dx * i},${w.y + w.dy * i}`);
  const step = (k, by) => { const list = keysOf(current), next = list[list.indexOf(k) + by]; if (next) inputs.get(next).focus(); };
  grid.style.gridTemplateColumns = `repeat(${right - left + 1}, minmax(0, 46px))`;
  for (const [k, c] of cells) {
    const [x, y] = k.split(',').map(Number), input = el('input', { maxLength: 1, autocomplete: 'off', spellcheck: false, ariaLabel: `Kratka ${x - left + 1}, ${y - top + 1}` });
    input.onfocus = () => { if (!keysOf(current).includes(k)) current = placed.find(w => keysOf(w).includes(k)); input.select(); };
    input.oninput = () => { game = !done; input.parentNode.classList.remove('good', 'bad'); if (input.value) step(k, 1); };
    input.onkeydown = e => { if (e.key === 'Backspace' && !input.value) { e.preventDefault(); step(k, -1); } };
    const cell = el('label', { className: 'cell' }, text('sup', numbers.get(k) || ''), input);
    cell.style.gridColumn = x - left + 1; cell.style.gridRow = y - top + 1;
    inputs.set(k, input); grid.append(cell);
  }
  const clue = w => btn(`${numbers.get(`${w.x},${w.y}`)}. ${w.clue} (${w.word.length})`, () => { current = w; inputs.get(`${w.x},${w.y}`).focus(); }, 'clue');
  const check = () => {
    if (revealed) return info.textContent = 'Rozwiązanie zostało pokazane. Zacznij nową krzyżówkę.';
    let wrong = 0;
    for (const [k, input] of inputs) {
      const ok = input.value && bare(input.value) === bare(cells.get(k).letter);
      if (!ok) wrong++;
      input.parentNode.classList.remove('good', 'bad');
      if (input.value) input.parentNode.classList.add(ok ? 'good' : 'bad');
      if (ok) input.value = cells.get(k).letter;
    }
    info.textContent = wrong ? `Zostało kratek do poprawienia: ${wrong}.` : 'Brawo! Krzyżówka rozwiązana.';
    if (!wrong && !done) { log('cross', true, placed.length); done = true; game = false; fly(10); const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + placed.length }); }
  };
  const reveal = () => { if (!done) log('cross', false, placed.length); done = revealed = true; game = false; for (const [k, input] of inputs) input.value = cells.get(k).letter; info.textContent = 'To jest rozwiązanie.'; };
  view(banner(), text('h2', 'Krzyżówka'),
    text('p', 'Przetłumacz polskie słowa i wpisz je w kratki. Kliknij hasło, aby przejść do jego pierwszej kratki, a na końcu naciśnij „Sprawdź”.', 'help'),
    grid, info, box('modes', btn('Sprawdź', check, 'primary'), btn('Pokaż rozwiązanie', reveal), btn('Nowa krzyżówka', crossword)),
    ...[['Poziomo', 1], ['Pionowo', 0]].map(([title, dx]) => box('panel clues', text('h3', title), ...placed.filter(w => w.dx === dx).map(clue))));
}
// temat i słowa: polski|angielski|włoski|hiszpański
const THEMES = `lotnisko|airport|aeroporto|aeropuerto;samolot|plane|aereo|avión;bagaż|luggage|bagaglio|equipaje;paszport|passport|passaporto|pasaporte;wycieczka|trip|viaggio|viaje;pilot|pilot|pilota|piloto;bilet|ticket|biglietto|billete;odlot|departure|partenza|salida
restauracja|restaurant|ristorante|restaurante;kelner|waiter|cameriere|camarero;widelec|fork|forchetta|tenedor;talerz|plate|piatto|plato;rachunek|bill|conto|cuenta;zupa|soup|zuppa|sopa;kucharz|chef|cuoco|cocinero;deser|dessert|dolce|postre
plaża|beach|spiaggia|playa;piasek|sand|sabbia|arena;fala|wave|onda|ola;muszla|shell|conchiglia|concha;morze|sea|mare|mar;parasol|parasol|ombrellone|sombrilla;krem z filtrem|sunscreen|crema solare|protector solar
szkoła|school|scuola|escuela;nauczyciel|teacher|insegnante|profesor;ołówek|pencil|matita|lápiz;tablica|blackboard|lavagna|pizarra;lekcja|lesson|lezione|clase;zeszyt|notebook|quaderno|cuaderno;zadanie domowe|homework|compiti|deberes
szpital|hospital|ospedale|hospital;pielęgniarka|nurse|infermiera|enfermera;lekarstwo|medicine|medicina|medicamento;pacjent|patient|paziente|paciente;karetka|ambulance|ambulanza|ambulancia;bandaż|bandage|benda|venda;operacja|surgery|intervento|operación
gospodarstwo|farm|fattoria|granja;krowa|cow|mucca|vaca;traktor|tractor|trattore|tractor;stodoła|barn|fienile|granero;siano|hay|fieno|heno;owca|sheep|pecora|oveja;rolnik|farmer|contadino|granjero
łazienka|bathroom|bagno|baño;mydło|soap|sapone|jabón;szczoteczka do zębów|toothbrush|spazzolino|cepillo de dientes;prysznic|shower|doccia|ducha;lustro|mirror|specchio|espejo;ręcznik|towel|asciugamano|toalla;wanna|bathtub|vasca|bañera
las|forest|foresta|bosque;drzewo|tree|albero|árbol;grzyb|mushroom|fungo|seta;wiewiórka|squirrel|scoiattolo|ardilla;sowa|owl|gufo|búho;mech|moss|muschio|musgo;lis|fox|volpe|zorro`.split('\n').map(line => line.split(';').map(item => item.split('|')));
let lastTheme = -1;
function luggage() {
  mark('play'); ++ticket; set = null; game = false;
  const col = { en: 1, it: 2, es: 3 }[lang];
  let n; do { n = Math.floor(Math.random() * THEMES.length); } while (n === lastTheme);
  lastTheme = n;
  const [theme, ...own] = THEMES[n];
  const good = shuffle(own).slice(0, 5), other = shuffle(THEMES.filter((_, i) => i !== n).flatMap(t => t.slice(1))).slice(0, 5);
  let packed = 0, errors = 0;
  const info = text('p', 'W walizce: 0 z 5.', 'lives'), list = box('packed'), end = box('modes'), pool = box('pool');
  const suitcase = box('suitcase', text('strong', `${theme[col]} · ${theme[0]}`), list);
  const pack = (chip, w, ok) => {
    if (chip.disabled || packed === 5 || errors === 3) return;
    game = true;
    log('bag', ok); chip.disabled = true; chip.textContent = `${w[col]} = ${w[0]}`; speak(w[col], lang);
    if (ok) {
      packed++; list.append(text('span', w[col], 'item')); chip.classList.add('in');
    } else { errors++; chip.classList.add('no'); }
    info.textContent = packed === 5 ? `Walizka spakowana! Pomyłki: ${errors}.` : errors === 3 ? 'Trzy pomyłki. Spróbuj z nową walizką.' : `W walizce: ${packed} z 5. Pomyłki: ${errors} z 3.${ok ? '' : ' To słowo tu nie pasuje.'}`;
    if (errors === 3) { game = false; end.append(btn('Nowa walizka', luggage, 'primary'), btn('Wróć na start', home)); }
    if (packed === 5) { game = false; const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + 5 }); fly(8); end.append(btn('Następna walizka', luggage, 'primary'), btn('Wróć na start', home)); }
  };
  const chips = shuffle([...good.map(w => [w, true]), ...other.map(w => [w, false])]).map(([w, ok]) => {
    const chip = btn(w[col], () => pack(chip, w, ok), 'chip');
    chip.lang = lang; chip.draggable = true; chip.ondragstart = e => e.dataTransfer.setData('text', String(chips.indexOf(chip)));
    chip.pack = () => pack(chip, w, ok);
    return chip;
  });
  suitcase.ondragover = e => e.preventDefault();
  suitcase.ondrop = e => { e.preventDefault(); chips[e.dataTransfer.getData('text')]?.pack(); };
  pool.append(...chips);
  view(banner(), text('h2', 'Spakuj walizkę'),
    text('p', 'Przeczytaj hasło na walizce i wrzuć do niej 5 słów, które do niego pasują. Po 3 pomyłkach runda się kończy. Kliknij słowo lub przeciągnij je na walizkę.', 'help'), pool, suitcase, info, end);
}
// czytanie: tekst [en, it, es] i pytania (pierwsza odpowiedź jest poprawna)
const READS = {
a1: { t: ['Anna lives in a small town. Every morning she drinks tea and walks to school. She is a teacher. Her dog, Max, waits for her at home.','Anna abita in una piccola città. Ogni mattina beve il tè e va a scuola a piedi. È un’insegnante. Il suo cane, Max, la aspetta a casa.','Anna vive en una ciudad pequeña. Cada mañana bebe té y va a la escuela a pie. Es profesora. Su perro, Max, la espera en casa.'],
q: ['Gdzie mieszka Anna?|W małym mieście|W dużym mieście|Na wsi','Co pije rano?|Herbatę|Kawę|Sok','Kim jest z zawodu?|Nauczycielką|Lekarką|Kucharką','Kto czeka w domu?|Pies|Kot|Brat'] },
a2: { t: ['Last Saturday Tom went to the sea by train. The weather was sunny, but the water was cold. He ate fish in a small restaurant and came home late in the evening.','Sabato scorso Tom è andato al mare in treno. C’era il sole, ma l’acqua era fredda. Ha mangiato il pesce in un piccolo ristorante ed è tornato a casa la sera tardi.','El sábado pasado Tom fue al mar en tren. Hacía sol, pero el agua estaba fría. Comió pescado en un pequeño restaurante y volvió a casa tarde por la noche.'],
q: ['Czym pojechał Tom?|Pociągiem|Samochodem|Autobusem','Jaka była woda?|Zimna|Ciepła|Brudna','Co zjadł?|Rybę|Pizzę|Zupę','Kiedy wrócił?|Późnym wieczorem|W południe|W niedzielę'] },
b1: { t: ['Marta had planned to fly to Rome on Friday, but her flight was cancelled because of fog. Instead of getting angry, she booked a night train. During the journey she met an elderly painter who recommended a museum she had never heard of.','Marta aveva programmato di volare a Roma venerdì, ma il volo è stato cancellato per la nebbia. Invece di arrabbiarsi, ha prenotato un treno notturno. Durante il viaggio ha conosciuto un anziano pittore che le ha consigliato un museo mai sentito prima.','Marta había planeado volar a Roma el viernes, pero cancelaron su vuelo por la niebla. En lugar de enfadarse, reservó un tren nocturno. Durante el viaje conoció a un pintor anciano que le recomendó un museo del que nunca había oído hablar.'],
q: ['Dlaczego odwołano lot?|Z powodu mgły|Z powodu strajku|Z powodu śniegu','Jak zareagowała Marta?|Zachowała spokój i zmieniła plan|Wróciła do domu|Zrobiła awanturę','Kogo poznała?|Starszego malarza|Młodego muzyka|Pracownika muzeum','Co jej polecił?|Muzeum|Restaurację|Hotel'] },
b2: { t: ['More and more companies let their staff work from home. Supporters claim it saves time and improves concentration. Critics, however, point out that new employees find it harder to learn the job and that the line between work and private life becomes blurred.','Sempre più aziende permettono ai dipendenti di lavorare da casa. I sostenitori affermano che fa risparmiare tempo e migliora la concentrazione. I critici, però, fanno notare che i nuovi assunti fanno più fatica a imparare il mestiere e che il confine tra lavoro e vita privata si fa sfumato.','Cada vez más empresas permiten a sus empleados trabajar desde casa. Sus defensores afirman que ahorra tiempo y mejora la concentración. Los críticos, sin embargo, señalan que a los nuevos les cuesta más aprender el oficio y que la frontera entre el trabajo y la vida privada se difumina.'],
q: ['Co według zwolenników daje praca z domu?|Oszczędność czasu i lepsze skupienie|Wyższe zarobki|Więcej urlopu','Komu jest trudniej?|Nowym pracownikom|Kierownikom|Klientom','Co się zaciera?|Granica między pracą a życiem prywatnym|Różnice w płacach|Podział obowiązków'] },
c1: { t: ['The old cinema was due to be demolished. What saved it was not an official decision but the stubbornness of its neighbours, who spent two years collecting signatures, raising money and, above all, persuading sceptics that a building can matter even when it makes no profit.','Il vecchio cinema doveva essere demolito. A salvarlo non fu una decisione ufficiale, ma la tenacia dei vicini, che per due anni raccolsero firme e fondi e, soprattutto, convinsero gli scettici che un edificio può contare anche quando non rende.','El viejo cine iba a ser derribado. Lo que lo salvó no fue una decisión oficial, sino la tozudez de los vecinos, que durante dos años recogieron firmas y dinero y, sobre todo, convencieron a los escépticos de que un edificio puede importar aunque no sea rentable.'],
q: ['Co ocaliło kino?|Upór sąsiadów|Decyzja urzędu|Bogaty sponsor','Jak długo trwały starania?|Dwa lata|Dwa miesiące|Dziesięć lat','Do czego przekonywano sceptyków?|Że budynek może być ważny bez zysku|Że kino będzie dochodowe|Że rozbiórka jest droga'] },
c2: { t: ['We like to think that we weigh evidence before forming an opinion. More often the order is reversed: the conclusion arrives first, and reason, like a diligent lawyer, is then hired to defend it. Noticing this does not make us immune, but it may make us slightly less certain.','Ci piace pensare di soppesare le prove prima di farci un’opinione. Più spesso l’ordine è invertito: prima arriva la conclusione, e poi la ragione, come un avvocato diligente, viene assunta per difenderla. Accorgersene non ci rende immuni, ma forse un po’ meno sicuri.','Nos gusta creer que sopesamos las pruebas antes de formarnos una opinión. Más a menudo el orden se invierte: primero llega la conclusión y luego la razón, como un abogado diligente, es contratada para defenderla. Advertirlo no nos inmuniza, pero quizá nos haga algo menos tajantes.'],
q: ['Co zwykle pojawia się najpierw?|Wniosek|Dowody|Wątpliwości','Do kogo porównano rozum?|Do prawnika|Do sędziego|Do świadka','Co daje świadomość tego mechanizmu?|Może nieco zmniejszyć pewność siebie|Całkowicie nas uodparnia|Nic nie zmienia'] } };
const MORE = {
a1: [{ t: ['My name is Paul and I am from Poland. I have a small family. My wife is called Ewa and we have one son. He is six years old. On Sundays we go to the park. My son rides his bike and we drink coffee on a bench. Then we eat lunch at home.','Mi chiamo Paul e sono polacco. Ho una piccola famiglia. Mia moglie si chiama Ewa e abbiamo un figlio. Ha sei anni. La domenica andiamo al parco. Mio figlio va in bicicletta e noi beviamo il caffè su una panchina. Poi pranziamo a casa.','Me llamo Paul y soy de Polonia. Tengo una familia pequeña. Mi mujer se llama Ewa y tenemos un hijo. Tiene seis años. Los domingos vamos al parque. Mi hijo monta en bicicleta y nosotros tomamos café en un banco. Después comemos en casa.'],
q: ['Ile lat ma syn?|Sześć|Dziesięć|Cztery','Kiedy chodzą do parku?|W niedziele|W soboty|Codziennie','Co robi syn w parku?|Jeździ na rowerze|Gra w piłkę|Czyta','Gdzie jedzą obiad?|W domu|W restauracji|W parku'] },
{ t: ['Julia works in a bakery near the station. She gets up at five o’clock because the shop opens at six. In the morning many people buy bread and coffee before they go to work. Julia likes her job: she knows the names of her customers and they often smile at her. She finishes at one. In the afternoon she sleeps for an hour, and then she meets her friend Sara. They walk by the river or go to the library. In the evening Julia cooks soup and reads in bed.','Julia lavora in un panificio vicino alla stazione. Si alza alle cinque perché il negozio apre alle sei. La mattina molte persone comprano pane e caffè prima di andare al lavoro. A Julia piace il suo lavoro: conosce i nomi dei clienti e loro spesso le sorridono. Finisce all’una. Nel pomeriggio dorme un’ora e poi incontra la sua amica Sara. Passeggiano lungo il fiume o vanno in biblioteca. La sera Julia cucina una zuppa e legge a letto.','Julia trabaja en una panadería cerca de la estación. Se levanta a las cinco porque la tienda abre a las seis. Por la mañana mucha gente compra pan y café antes de ir al trabajo. A Julia le gusta su trabajo: sabe los nombres de sus clientes y ellos a menudo le sonríen. Termina a la una. Por la tarde duerme una hora y después queda con su amiga Sara. Pasean junto al río o van a la biblioteca. Por la noche Julia prepara sopa y lee en la cama.'],
q: ['Gdzie pracuje Julia?|W piekarni|W bibliotece|Na dworcu','O której otwierają sklep?|O szóstej|O piątej|O pierwszej','Co robi po pracy?|Śpi godzinę|Gotuje obiad|Idzie do szkoły','Z kim się spotyka?|Z przyjaciółką|Z bratem|Z klientem','Co robi wieczorem?|Gotuje zupę i czyta|Ogląda telewizję|Spaceruje'] }],
a2: [{ t: ['Last month my sister and I visited our aunt in the mountains. We travelled by bus for five hours. Her house is old and has a big wooden balcony. On the first day it rained, so we stayed inside and baked an apple cake. The next morning the sun came out. We walked to a small lake and took many photos. My sister wanted to swim, but the water was too cold. We are going to visit our aunt again in summer.','Il mese scorso io e mia sorella siamo andati a trovare nostra zia in montagna. Abbiamo viaggiato in autobus per cinque ore. La sua casa è vecchia e ha un grande balcone di legno. Il primo giorno è piovuto, quindi siamo rimasti dentro e abbiamo fatto una torta di mele. La mattina dopo è uscito il sole. Siamo andati a piedi a un piccolo lago e abbiamo fatto tante foto. Mia sorella voleva nuotare, ma l’acqua era troppo fredda. Torneremo dalla zia in estate.','El mes pasado mi hermana y yo visitamos a nuestra tía en la montaña. Viajamos cinco horas en autobús. Su casa es antigua y tiene un gran balcón de madera. El primer día llovió, así que nos quedamos dentro e hicimos una tarta de manzana. A la mañana siguiente salió el sol. Fuimos andando a un pequeño lago y sacamos muchas fotos. Mi hermana quería nadar, pero el agua estaba demasiado fría. Vamos a visitar a nuestra tía otra vez en verano.'],
q: ['Jak długo trwała podróż?|Pięć godzin|Dwie godziny|Cały dzień','Co robili, gdy padało?|Piekli szarlotkę|Grali w karty|Spali','Dokąd poszli następnego dnia?|Nad jezioro|Na szczyt|Do sklepu','Dlaczego siostra nie pływała?|Woda była za zimna|Padało|Nie umie pływać'] },
{ t: ['When Marek started his new job in another city, he did not know anyone. During the first week he ate lunch alone and went home straight after work. His flat was small and very quiet. One evening he saw a notice in the library about a free language club that met every Wednesday. He was a bit nervous, but he decided to go. There were ten people around a long table, and a woman called Irene offered him tea. They talked about food, films and travelling. Marek made some mistakes, but nobody laughed at him. After the meeting two members invited him to play football on Saturday. Now he has several friends, speaks more confidently and no longer wants to move back.','Quando Marek ha cominciato il nuovo lavoro in un’altra città, non conosceva nessuno. La prima settimana pranzava da solo e dopo il lavoro tornava subito a casa. Il suo appartamento era piccolo e molto silenzioso. Una sera ha visto in biblioteca l’avviso di un circolo linguistico gratuito che si riuniva ogni mercoledì. Era un po’ nervoso, ma ha deciso di andare. C’erano dieci persone intorno a un lungo tavolo e una donna di nome Irene gli ha offerto il tè. Hanno parlato di cibo, film e viaggi. Marek ha fatto qualche errore, ma nessuno ha riso di lui. Dopo l’incontro due persone lo hanno invitato a giocare a calcio sabato. Adesso ha diversi amici, parla con più sicurezza e non vuole più tornare indietro.','Cuando Marek empezó su nuevo trabajo en otra ciudad, no conocía a nadie. La primera semana comía solo y después del trabajo volvía directamente a casa. Su piso era pequeño y muy silencioso. Una tarde vio en la biblioteca un anuncio de un club de idiomas gratuito que se reunía todos los miércoles. Estaba un poco nervioso, pero decidió ir. Había diez personas alrededor de una mesa larga y una mujer llamada Irene le ofreció té. Hablaron de comida, películas y viajes. Marek cometió algunos errores, pero nadie se rio de él. Después de la reunión dos miembros lo invitaron a jugar al fútbol el sábado. Ahora tiene varios amigos, habla con más seguridad y ya no quiere volver.'],
q: ['Jak Marek spędzał pierwszy tydzień?|Jadł sam i wracał prosto do domu|Chodził na mecze|Zwiedzał miasto','Gdzie zobaczył ogłoszenie?|W bibliotece|W pracy|Na przystanku','Kiedy spotykał się klub?|W środy|W soboty|W poniedziałki','Kto poczęstował go herbatą?|Irene|Bibliotekarka|Szef','Na co go zaproszono?|Na piłkę nożną|Na kolację|Do kina'] }],
b1: [{ t: ['For years Elena drove to work, even though her office was only four kilometres away. She spent more time looking for a parking space than actually driving. When her car broke down, she borrowed her neighbour’s old bicycle, intending to use it for a few days. The first morning was exhausting and she arrived with wet shoes. However, by the end of the week she had discovered a path through the park that she had never noticed before. She slept better and stopped buying so much coffee. When the mechanic finally called, she realised she was in no hurry to collect the car. She now uses it only for long journeys and has bought a bicycle of her own.','Per anni Elena è andata al lavoro in macchina, anche se l’ufficio era a soli quattro chilometri. Passava più tempo a cercare parcheggio che a guidare. Quando la macchina si è rotta, ha preso in prestito la vecchia bicicletta del vicino, pensando di usarla per qualche giorno. La prima mattina è stata faticosissima ed è arrivata con le scarpe bagnate. Tuttavia, alla fine della settimana aveva scoperto un sentiero nel parco che non aveva mai notato. Dormiva meglio e aveva smesso di comprare tanto caffè. Quando finalmente il meccanico ha chiamato, si è resa conto di non avere fretta di ritirare l’auto. Ora la usa solo per i viaggi lunghi e si è comprata una bicicletta tutta sua.','Durante años Elena fue al trabajo en coche, aunque su oficina estaba a solo cuatro kilómetros. Pasaba más tiempo buscando aparcamiento que conduciendo. Cuando se le averió el coche, pidió prestada la vieja bicicleta de su vecino con la idea de usarla unos días. La primera mañana fue agotadora y llegó con los zapatos mojados. Sin embargo, al final de la semana había descubierto un camino por el parque en el que nunca se había fijado. Dormía mejor y dejó de comprar tanto café. Cuando por fin la llamó el mecánico, se dio cuenta de que no tenía prisa por recoger el coche. Ahora solo lo usa para viajes largos y se ha comprado su propia bicicleta.'],
q: ['Dlaczego pożyczyła rower?|Zepsuł się jej samochód|Chciała schudnąć|Zabrakło parkingu','Jaki był pierwszy poranek?|Męczący|Przyjemny|Słoneczny','Co odkryła w parku?|Nieznaną wcześniej ścieżkę|Kawiarnię|Warsztat','Kiedy teraz używa auta?|Tylko na długie trasy|Codziennie|Gdy pada'] },
{ t: ['The village of San Pietro had been losing inhabitants for decades. Young people left to study and rarely came back, the school closed, and the only shop opened just two mornings a week. Then the mayor made an unusual offer: empty houses could be bought for one euro, provided that the new owners repaired them within three years. Journalists arrived, and hundreds of emails followed. Many people, however, gave up when they learned how much the repairs would cost. Those who stayed were not the richest but the most patient. A carpenter from Norway opened a workshop, and a family from Argentina, whose great-grandparents had been born nearby, started a bakery. Not everything has gone smoothly: the internet connection is poor and the nearest hospital is an hour away. Still, last September the school reopened with eleven pupils. The mayor says that the cheap houses attracted attention, but it was the neighbours’ willingness to help that convinced people to stay.','Il paese di San Pietro perdeva abitanti da decenni. I giovani partivano per studiare e raramente tornavano, la scuola ha chiuso e l’unico negozio apriva solo due mattine alla settimana. Poi il sindaco ha fatto un’offerta insolita: le case vuote si potevano comprare per un euro, a condizione che i nuovi proprietari le ristrutturassero entro tre anni. Sono arrivati i giornalisti e poi centinaia di e-mail. Molti però hanno rinunciato quando hanno saputo quanto sarebbero costati i lavori. Sono rimasti non i più ricchi, ma i più pazienti. Un falegname norvegese ha aperto un laboratorio e una famiglia argentina, i cui bisnonni erano nati nei dintorni, ha avviato un panificio. Non è andato tutto liscio: la connessione internet è scarsa e l’ospedale più vicino è a un’ora di distanza. Eppure lo scorso settembre la scuola ha riaperto con undici alunni. Secondo il sindaco le case a basso prezzo hanno attirato l’attenzione, ma è stata la disponibilità dei vicini ad aiutare a convincere le persone a restare.','El pueblo de San Pietro llevaba décadas perdiendo habitantes. Los jóvenes se iban a estudiar y rara vez volvían, la escuela cerró y la única tienda abría solo dos mañanas a la semana. Entonces el alcalde hizo una oferta poco habitual: las casas vacías se podían comprar por un euro, siempre que los nuevos propietarios las reformaran en tres años. Llegaron los periodistas y después cientos de correos. Muchos, sin embargo, renunciaron al saber cuánto costarían las obras. Se quedaron no los más ricos, sino los más pacientes. Un carpintero noruego abrió un taller y una familia argentina, cuyos bisabuelos habían nacido cerca, montó una panadería. No todo ha ido sobre ruedas: la conexión a internet es mala y el hospital más cercano está a una hora. Aun así, el pasado septiembre la escuela reabrió con once alumnos. Según el alcalde, las casas baratas atrajeron la atención, pero fue la disposición de los vecinos a ayudar lo que convenció a la gente de quedarse.'],
q: ['Jaki był warunek kupna domu?|Remont w ciągu trzech lat|Zameldowanie dzieci|Otwarcie firmy','Dlaczego wielu zrezygnowało?|Ze względu na koszty remontu|Z powodu pogody|Bo brakowało domów','Kto otworzył piekarnię?|Rodzina z Argentyny|Stolarz z Norwegii|Burmistrz','Z czym jest problem?|Ze słabym internetem|Z brakiem wody|Z drogami','Co zdaniem burmistrza zatrzymało ludzi?|Pomoc sąsiadów|Niska cena|Nowa szkoła'] }] };
Object.assign(MORE, {
b2: [{ t: ['A few years ago our town library was nearly empty. Instead of cutting its hours, the director decided to lend more than books. Residents can now borrow drills, sewing machines and even a tent. Each item comes with a short instruction card, and volunteers run repair evenings once a month. Some people feared that the tools would be damaged or never returned, but losses have been surprisingly small. The director believes people take care of things when they feel that these belong to everyone. Visits have doubled, and many who came for a ladder left with a novel as well.','Qualche anno fa la biblioteca della nostra città era quasi vuota. Invece di ridurre l’orario, la direttrice ha deciso di prestare non solo libri. Ora i residenti possono prendere in prestito trapani, macchine da cucire e perfino una tenda. Ogni oggetto ha una breve scheda di istruzioni e una volta al mese i volontari organizzano serate di riparazione. Alcuni temevano che gli attrezzi venissero danneggiati o mai restituiti, ma le perdite sono state sorprendentemente poche. Secondo la direttrice le persone hanno cura delle cose quando sentono che appartengono a tutti. Le visite sono raddoppiate e molti, venuti per una scala, sono usciti anche con un romanzo.','Hace unos años la biblioteca de nuestra ciudad estaba casi vacía. En lugar de recortar el horario, la directora decidió prestar algo más que libros. Ahora los vecinos pueden llevarse taladros, máquinas de coser e incluso una tienda de campaña. Cada objeto tiene una breve ficha de instrucciones y una vez al mes unos voluntarios organizan tardes de reparación. Algunos temían que las herramientas se estropearan o no se devolvieran, pero las pérdidas han sido sorprendentemente pocas. La directora cree que la gente cuida las cosas cuando siente que son de todos. Las visitas se han duplicado y muchos que fueron a por una escalera salieron también con una novela.'],
q: ['Jaki był problem biblioteki?|Prawie nikt do niej nie chodził|Brakowało książek|Była za mała','Co dodatkowo można wypożyczyć?|Narzędzia i namiot|Samochód|Telefony','Jakie obawy miały niektóre osoby?|Że rzeczy zostaną zniszczone lub nie wrócą|Że będzie za drogo|Że zabraknie wolontariuszy','Jak zmieniła się liczba odwiedzin?|Podwoiła się|Spadła|Nie zmieniła się'] },
{ t: ['Most of us assume that doing several things at once saves time. We answer messages during meetings, listen to a podcast while writing an email and glance at the news between two tasks. Researchers who study attention are sceptical. What feels like doing two things simultaneously is usually rapid switching from one to the other, and every switch has a price: we need a moment to remember where we were. The price seems small, but it adds up over a working day. There are exceptions. Walking and talking rarely get in each other’s way, because one of them is largely automatic. The difficulty arises when both activities require language or decisions. Some companies have therefore introduced quiet hours, during which nobody is expected to reply. Employees were doubtful at first, afraid of missing something urgent. After a month, however, most of them reported that they finished important work earlier and went home less exhausted.','Quasi tutti pensiamo che fare più cose insieme faccia risparmiare tempo. Rispondiamo ai messaggi durante le riunioni, ascoltiamo un podcast mentre scriviamo un’e-mail e diamo un’occhiata alle notizie tra un compito e l’altro. I ricercatori che studiano l’attenzione sono scettici. Ciò che sembra fare due cose contemporaneamente è di solito un passaggio rapido dall’una all’altra, e ogni passaggio ha un costo: ci serve un momento per ricordare dove eravamo. Il costo sembra piccolo, ma nell’arco di una giornata si accumula. Ci sono eccezioni. Camminare e parlare si disturbano di rado, perché una delle due attività è in gran parte automatica. La difficoltà nasce quando entrambe richiedono il linguaggio o decisioni. Alcune aziende hanno quindi introdotto ore di silenzio, durante le quali nessuno è tenuto a rispondere. All’inizio i dipendenti erano dubbiosi e temevano di perdere qualcosa di urgente. Dopo un mese, però, la maggior parte ha dichiarato di finire prima il lavoro importante e di tornare a casa meno sfinita.','Casi todos damos por hecho que hacer varias cosas a la vez ahorra tiempo. Contestamos mensajes en las reuniones, escuchamos un pódcast mientras escribimos un correo y echamos un vistazo a las noticias entre dos tareas. Los investigadores que estudian la atención se muestran escépticos. Lo que parece hacer dos cosas simultáneamente suele ser un cambio rápido de una a otra, y cada cambio tiene un precio: necesitamos un momento para recordar dónde estábamos. El precio parece pequeño, pero a lo largo de la jornada se acumula. Hay excepciones. Caminar y hablar rara vez se estorban, porque una de las dos actividades es en gran parte automática. La dificultad surge cuando ambas exigen lenguaje o decisiones. Por eso algunas empresas han implantado horas de silencio, en las que nadie está obligado a responder. Al principio los empleados dudaban, temiendo perderse algo urgente. Al cabo de un mes, sin embargo, la mayoría afirmó que terminaba antes el trabajo importante y volvía a casa menos agotada.'],
q: ['Czym zwykle jest robienie dwóch rzeczy naraz?|Szybkim przełączaniem uwagi|Prawdziwą równoczesnością|Formą odpoczynku','Kiedy czynności sobie nie przeszkadzają?|Gdy jedna jest w dużej mierze automatyczna|Gdy obie wymagają języka|Gdy trwają krótko','Co wprowadziły niektóre firmy?|Ciche godziny|Zakaz telefonów|Krótszy tydzień','Jaki był efekt po miesiącu?|Ważna praca kończona wcześniej|Więcej pilnych problemów|Dłuższe zebrania'] }],
c1: [{ t: ['Every translator knows the moment when a perfectly ordinary word refuses to cross into another language. It is rarely the rare or technical term that causes trouble, since dictionaries deal with those. The real difficulty lies in words that carry a whole way of life with them: a particular kind of politeness, a shade of affection, a joke that everyone at home would recognise. The translator may explain, substitute or simply give up, and each choice betrays something. Readers, unaware of the struggle, tend to notice only the failures. A good translation is therefore an odd achievement, admired most when nobody realises that anything had to be solved.','Ogni traduttore conosce il momento in cui una parola del tutto comune si rifiuta di passare in un’altra lingua. Raramente è il termine raro o tecnico a creare problemi, perché a quello pensano i dizionari. La vera difficoltà sta nelle parole che portano con sé un intero modo di vivere: una certa forma di cortesia, una sfumatura di affetto, una battuta che a casa tutti riconoscerebbero. Il traduttore può spiegare, sostituire o semplicemente arrendersi, e ogni scelta tradisce qualcosa. I lettori, ignari della lotta, tendono a notare solo i fallimenti. Una buona traduzione è dunque una strana conquista, tanto più ammirata quanto meno ci si accorge che c’era qualcosa da risolvere.','Todo traductor conoce ese momento en que una palabra de lo más corriente se niega a pasar a otra lengua. Rara vez es el término raro o técnico el que da problemas, pues de esos se ocupan los diccionarios. La verdadera dificultad está en las palabras que arrastran consigo toda una forma de vivir: cierta clase de cortesía, un matiz de cariño, una broma que en casa todos reconocerían. El traductor puede explicar, sustituir o sencillamente rendirse, y cada opción traiciona algo. Los lectores, ajenos a la lucha, tienden a fijarse solo en los fallos. Una buena traducción es, pues, un logro peculiar, más admirado cuanto menos se advierte que había algo que resolver.'],
q: ['Które słowa sprawiają największy kłopot?|Niosące cały sposób życia|Techniczne|Bardzo rzadkie','Co czytelnicy zwykle zauważają?|Tylko potknięcia|Trud tłumacza|Każdy wybór','Kiedy przekład budzi największy podziw?|Gdy nie widać, że coś trzeba było rozwiązać|Gdy ma dużo przypisów|Gdy jest dosłowny'] },
{ t: ['When the city proposed closing the main square to cars, the shopkeepers were almost unanimous: it would ruin them. Customers, they argued, would not walk three hundred metres with heavy bags, and the square would be deserted by six in the evening. The council, somewhat unusually, neither dismissed these fears nor gave in to them. It announced a trial lasting one year and agreed in advance which figures would decide the matter: turnover, footfall, delivery times and complaints from residents. The first months seemed to confirm the pessimists, not least because the trial began in November. By summer, however, café tables had spread across what used to be parking spaces, and takings in most businesses had recovered. Not in all of them. A furniture dealer moved to the outskirts, and the pharmacist still maintains that elderly customers have been forgotten. When the year ended, the closure was made permanent, with a small bus added for those who cannot walk far. What strikes me is less the outcome than the method. Agreeing on what would count as failure before knowing the result is something public debates rarely manage, perhaps because it obliges everyone to admit that they might be wrong.','Quando il comune ha proposto di chiudere alle auto la piazza principale, i negozianti erano quasi unanimi: sarebbe stata la loro rovina. I clienti, sostenevano, non avrebbero fatto trecento metri con le borse pesanti e alle sei di sera la piazza sarebbe stata deserta. L’amministrazione, cosa piuttosto insolita, non ha liquidato questi timori né vi ha ceduto. Ha annunciato una sperimentazione di un anno e ha concordato in anticipo quali dati avrebbero deciso la questione: fatturato, passaggio, tempi di consegna e reclami dei residenti. I primi mesi sembravano dare ragione ai pessimisti, anche perché la prova era cominciata a novembre. In estate, però, i tavolini dei caffè avevano invaso quelli che un tempo erano parcheggi e gli incassi della maggior parte delle attività si erano ripresi. Non di tutte. Un mobiliere si è trasferito in periferia e il farmacista sostiene ancora che i clienti anziani siano stati dimenticati. Alla fine dell’anno la chiusura è diventata definitiva, con l’aggiunta di un piccolo autobus per chi non può camminare a lungo. Mi colpisce meno il risultato che il metodo. Stabilire che cosa conterà come fallimento prima di conoscere l’esito è qualcosa che il dibattito pubblico riesce a fare di rado, forse perché obbliga tutti ad ammettere di potersi sbagliare.','Cuando el ayuntamiento propuso cerrar al tráfico la plaza mayor, los comerciantes fueron casi unánimes: sería su ruina. Los clientes, decían, no iban a andar trescientos metros cargados de bolsas y a las seis de la tarde la plaza estaría desierta. El consistorio, cosa poco habitual, ni despachó esos temores ni cedió ante ellos. Anunció una prueba de un año y acordó de antemano qué datos decidirían la cuestión: facturación, afluencia, tiempos de reparto y quejas de los vecinos. Los primeros meses parecían dar la razón a los pesimistas, entre otras cosas porque la prueba empezó en noviembre. En verano, sin embargo, las terrazas de los cafés se habían extendido por lo que antes eran aparcamientos y la caja de la mayoría de los negocios se había recuperado. No la de todos. Un vendedor de muebles se trasladó a las afueras y el farmacéutico sigue sosteniendo que se han olvidado de los clientes mayores. Al acabar el año el cierre se hizo definitivo, con un pequeño autobús para quienes no pueden caminar mucho. Me llama menos la atención el resultado que el método. Fijar qué contará como fracaso antes de conocer el desenlace es algo que el debate público rara vez consigue, quizá porque obliga a todos a admitir que pueden estar equivocados.'],
q: ['Czego obawiali się sklepikarze?|Że stracą klientów i zbankrutują|Że wzrosną czynsze|Że zabraknie parkingów dla nich','Co zrobiła rada miasta?|Ustaliła z góry kryteria rocznej próby|Od razu zamknęła plac|Wycofała pomysł','Dlaczego początek wypadł słabo?|Próba ruszyła w listopadzie|Trwał remont|Nie było autobusu','Kto się przeniósł?|Sprzedawca mebli|Aptekarz|Właściciel kawiarni','Co autor ceni najbardziej?|Metodę rozstrzygania sporu|Sam wynik|Nowy autobus'] }],
c2: [{ t: ['There is a peculiar pleasure in being bored on a long train journey, and it is one we are steadily abolishing. Deprived of anything to do, the mind does not simply switch off. It wanders, rehearses old quarrels, stumbles upon the solution to a problem it had abandoned weeks before. None of this can be ordered in advance, which is precisely why it is so easily dismissed as wasted time. I am not suggesting that we throw our phones out of the window. I merely suspect that a life in which every gap is filled leaves little room for the thoughts that arrive uninvited.','C’è un piacere particolare nell’annoiarsi durante un lungo viaggio in treno, ed è un piacere che stiamo progressivamente abolendo. Privata di ogni occupazione, la mente non si spegne affatto. Vaga, ripassa vecchi litigi, inciampa nella soluzione di un problema abbandonato settimane prima. Niente di tutto questo si può ordinare in anticipo, ed è proprio per questo che viene liquidato così facilmente come tempo perso. Non sto proponendo di buttare il telefono dal finestrino. Sospetto soltanto che una vita in cui ogni vuoto viene riempito lasci poco spazio ai pensieri che arrivano senza invito.','Hay un placer peculiar en aburrirse durante un largo viaje en tren, y es un placer que estamos aboliendo poco a poco. Privada de toda ocupación, la mente no se apaga sin más. Divaga, repasa viejas discusiones, tropieza con la solución de un problema que había abandonado semanas atrás. Nada de esto puede encargarse de antemano, y precisamente por eso se despacha con tanta facilidad como tiempo perdido. No propongo que tiremos el móvil por la ventanilla. Solo sospecho que una vida en la que se llena cada hueco deja poco sitio a los pensamientos que llegan sin invitación.'],
q: ['Co robi umysł pozbawiony zajęcia?|Błądzi i czasem znajduje rozwiązania|Wyłącza się|Zasypia','Dlaczego ten czas uważa się za stracony?|Bo efektów nie da się zaplanować|Bo trwa za długo|Bo męczy','Co sugeruje autor?|Że warto zostawiać puste chwile|Żeby wyrzucić telefony|Żeby nie jeździć pociągami'] },
{ t: ['My grandmother kept a notebook of recipes in which almost nothing was measured. Flour was added until the dough felt right, the oven was to be hot but not angry, and one sauce was to be taken off the heat when it began to sigh. As a young man I found this maddening. I wanted grams and minutes, and I supposed that the vagueness betrayed a lack of rigour. I have since changed my mind, though not entirely. Precise instructions are a marvellous thing: they allow a stranger on another continent to reproduce a dish she has never tasted. Yet they also conceal how much the cook must still judge, since flour varies, ovens lie and eggs come in every size. My grandmother’s phrases did not pretend otherwise. They were addressed to someone standing beside her, watching, being corrected, and gradually acquiring the very judgement that the words presupposed. The notebook was never meant to replace that apprenticeship; it was merely its reminder. Much of what we know is of this kind. We can write it down only for those who already half know it, and something is lost whenever we imagine that the written version is the whole. When she died, the recipes survived intact, and several of them have not been successfully cooked since.','Mia nonna teneva un quaderno di ricette in cui quasi nulla era misurato. La farina si aggiungeva finché l’impasto non era come si deve, il forno doveva essere caldo ma non arrabbiato e una certa salsa andava tolta dal fuoco quando cominciava a sospirare. Da giovane lo trovavo esasperante. Volevo grammi e minuti e supponevo che quella vaghezza tradisse mancanza di rigore. Da allora ho cambiato idea, anche se non del tutto. Le istruzioni precise sono una cosa meravigliosa: permettono a una sconosciuta in un altro continente di riprodurre un piatto che non ha mai assaggiato. Eppure nascondono quanto il cuoco debba ancora giudicare, perché le farine variano, i forni mentono e le uova hanno tutte le misure. Le frasi di mia nonna non fingevano il contrario. Erano rivolte a chi le stava accanto, guardava, veniva corretto e a poco a poco acquisiva proprio quel giudizio che le parole presupponevano. Il quaderno non doveva sostituire quell’apprendistato: ne era solo il promemoria. Molto di ciò che sappiamo è di questo tipo. Possiamo scriverlo soltanto per chi lo sa già a metà, e qualcosa si perde ogni volta che immaginiamo che la versione scritta sia tutto. Quando è morta, le ricette sono rimaste intatte, e diverse non sono più riuscite a nessuno.','Mi abuela guardaba un cuaderno de recetas en el que casi nada estaba medido. La harina se añadía hasta que la masa estuviera en su punto, el horno debía estar caliente pero no enfadado y cierta salsa había que apartarla del fuego cuando empezara a suspirar. De joven aquello me sacaba de quicio. Quería gramos y minutos, y suponía que la vaguedad delataba falta de rigor. Desde entonces he cambiado de opinión, aunque no del todo. Las instrucciones precisas son algo maravilloso: permiten que una desconocida en otro continente reproduzca un plato que nunca ha probado. Sin embargo, ocultan cuánto tiene que juzgar todavía quien cocina, porque las harinas varían, los hornos mienten y los huevos son de todos los tamaños. Las frases de mi abuela no fingían lo contrario. Iban dirigidas a quien estaba a su lado, miraba, era corregido y poco a poco adquiría precisamente el criterio que las palabras daban por supuesto. El cuaderno nunca pretendió sustituir aquel aprendizaje; era solo su recordatorio. Mucho de lo que sabemos es de esta índole. Solo podemos escribirlo para quien ya lo sabe a medias, y algo se pierde cada vez que imaginamos que la versión escrita lo es todo. Cuando murió, las recetas se conservaron intactas, y a varias nadie ha vuelto a cogerles el punto.'],
q: ['Co drażniło autora w młodości?|Brak dokładnych miar|Smak potraw|Nieczytelne pismo','Co jest zaletą precyzyjnych przepisów?|Pozwalają obcej osobie odtworzyć danie|Zastępują doświadczenie|Skracają gotowanie','Do kogo kierowane były zapiski babci?|Do osoby uczącej się obok niej|Do wydawcy|Do nieznajomych','Czym był zeszyt?|Przypomnieniem praktycznej nauki|Pełnym podręcznikiem|Pamiętnikiem','Co stało się po jej śmierci?|Części dań nikt już nie potrafił przyrządzić|Zeszyt zaginął|Przepisy zmieniono'] }] });
for (const k in READS) READS[k] = [READS[k], ...(MORE[k] || [])];
function reading(index) {
  mark('play'); ++ticket; set = null; game = false;
  const list = READS[level], i = { en: 0, it: 1, es: 2 }[lang], done = read('reads', {});
  if (index === undefined) {
    return view(banner(), text('h2', 'Wybierz tekst'), text('p', 'Każdy kolejny tekst jest dłuższy.', 'help'), box('tiles', ...list.map((r, k) => {
      const score = done[`${lang}:${level}:${k}`];
      return box(`ticket ${score === undefined ? 'new' : 'done'}`, text('small', score === undefined ? 'Nowy' : '✓ Przeczytany'), text('strong', k + 1),
        text('span', score === undefined ? `Słów: ${r.t[i].split(' ').length}` : `Wynik: ${score} z ${r.q.length}`), btn(score === undefined ? 'Start' : 'Powtórz', () => reading(k), score === undefined ? 'primary' : ''));
    })));
  }
  const r = list[index], body = r.t[i];
  let left = r.q.length, first = 0;
  const info = text('p', '', 'lives'), end = box('modes');
  const blocks = r.q.map((line, n) => {
    const [ask, ...answers] = line.split('|'), note = text('p', ''); let tries = 0;
    const opts = shuffle(answers).map(a => btn(a, e => {
      if (opts[0].ariaDisabled === 'true') return;
      const ok = a === answers[0];
      if (!ok) { e.currentTarget.classList.add('bad'); e.currentTarget.disabled = true; if (++tries < 2) return note.textContent = 'Jeszcze nie. Przeczytaj tekst jeszcze raz.'; }
      opts.forEach(o => { o.ariaDisabled = 'true'; if (o.textContent === answers[0]) o.classList.add('good'); });
      log('read', ok && !tries); note.textContent = ok ? 'Dobrze.' : `Poprawna odpowiedź: ${answers[0]}.`; if (ok && !tries) first++;
      if (!--left) { info.textContent = `Za pierwszym razem: ${first} z ${r.q.length}.`; fly(6); const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + r.q.length }); write('reads', { ...read('reads', {}), [`${lang}:${level}:${index}`]: first }); if (list[index + 1]) end.append(btn('Następny tekst', () => reading(index + 1), 'primary')); end.append(btn('Lista tekstów', () => reading())); }
    }, 'option'));
    return box('panel', text('h3', `${n + 1}. ${ask}`), ...opts, note);
  });
  view(banner(), text('h2', 'Czytanie ze zrozumieniem'), text('p', 'Przeczytaj tekst i odpowiedz na pytania. Na każde masz dwie próby.', 'help'),
    el('article', { className: 'story', textContent: body, lang }), box('modes', btn('Posłuchaj tekstu', () => speak(body, lang))), ...blocks, info, end);
}
async function start(only) {
  if (!only && mode === 'read') return reading();
  mark('play');
  if (!only && mode === 'bag') return luggage();
  if (!only && mode === 'pairs') return pairs();
  if (!only && mode === 'cross') return crossword();
  const t = ++ticket, bank = (await loadBank(lang, level)).filter(q => mode === 'all' || (q.type || 'choice') === (mode === 'hang' ? 'type' : mode)); if (t !== ticket) return;
  if (!bank.length) return view(el('h2', { textContent: 'Ten poziom nie ma jeszcze pytań' }), btn('Wróć i wybierz A1', home, 'primary'));
  const list = only ? shuffle(only) : mode === 'hang' ? shuffle(bank).slice(0, 10).map(q => ({ ...q, hang: true })) : pickSet(bank, progress(key()));
  if (!list.length) {
    const weak = bank.filter(q => progress(key()).weak.includes(q.id));
    return view(el('h2', { textContent: 'Wszystkie pytania z tego poziomu już za Tobą' }),
      ...(weak.length ? [btn('Powtórz słabe', () => start(weak.slice(0, 15)), 'primary')] : []),
      btn('Zacznij cykl od nowa', () => { write(key(), { ...progress(key()), seen: progress(key()).seen.filter(id => !bank.some(q => q.id === id)) }); start(); }));
  }
  set = { list, i: 0, ok: 0, streak: 0, missed: [] }; question();
}

function drag(word, line) {
  let start = null, moved = false;
  word.onpointerdown = e => { if (word.parentNode !== line) return; start = [e.clientX, e.clientY]; moved = false; word.setPointerCapture(e.pointerId); };
  word.onpointermove = e => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8) return;
    moved = true;
    const other = document.elementFromPoint(e.clientX, e.clientY)?.closest('.word');
    if (!other || other === word || other.parentNode !== line) return;
    const r = other.getBoundingClientRect(); line.insertBefore(word, e.clientX < r.left + r.width / 2 ? other : other.nextSibling); word.setPointerCapture(e.pointerId);
  };
  word.onpointerup = () => { start = null; };
  word.addEventListener('click', e => { if (moved) { moved = false; e.stopImmediatePropagation(); } }, true);
  const click = word.onclick; word.onclick = null; word.addEventListener('click', click);
}
function question() {
  const { list, i } = set, q = list[i], right = q.options[q.answer].split('|')[0];
  const bar = el('div', { className: 'bar', ariaLabel: `Pytanie ${i + 1} z ${list.length}` }, ...list.map((_, n) => el('b', { className: n < i ? (set.missed.includes(list[n]) ? 'bad' : 'good') : n === i ? 'now' : '' })));
  const meta = text('p', `Zadanie ${i + 1} z ${list.length}. Trafność ${i ? Math.round(100 * set.ok / i) : 0}%. Seria ${set.streak}.`);
  const feedback = el('div', { role: 'status' }), note = text('p', '');
  let answered = false, said = right.split('/')[0];
  const finish = (ok, note2) => {
    answered = true; set.touched = true; if (!q.hang && !q.listen) record(key(), q.id, ok);
    const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + 1 });
    if (!q.hang) { const s = read('stats', { n: 0, ok: 0 }); write('stats', { n: s.n + 1, ok: s.ok + (ok ? 1 : note2 ? .5 : 0) }); }
    feedback.className = ok ? 'won' : note2 ? 'hinted' : 'lost';
    if (ok) { fly(1); set.ok++; set.streak++; } else { if (note2) set.ok += .5; set.streak = 0; set.missed.push(q); }
    keep(i + 1);
    const next = btn(i + 1 < list.length ? 'Dalej' : 'Zobacz wynik', () => { set.i++; set.i < set.list.length ? question() : summary(); }, 'primary next');
    log(q.hang ? 'hang' : q.listen ? 'listen' : q.type || 'choice', ok);
    if (q.full) feedback.append(text('p', `Z interpunkcją: ${q.full}.`));
    feedback.append(text('p', note2 || (ok ? `Dobrze. ${q.type === 'type' ? 'Poprawna pisownia: ' + (q.art ? q.art + (q.art.endsWith('’') ? '' : ' ') : '') + right.split('/').join(', ') + '.' : q.why}` : `Nie tym razem. Poprawnie: ${right}. ${q.why}`)), ...(q.type ? [btn('Posłuchaj', () => speak(said, lang))] : []), next); next.focus();
  };
  let title = q.q, body;
  if (q.listen) {
    const word = right.split('/')[0], meaning = q.q.split(': ').pop();
    title = 'Posłuchaj i zapisz';
    const input = el('input', { ariaLabel: 'Co słyszysz', placeholder: 'Zapisz to, co słyszysz', autocomplete: 'off', spellcheck: false });
    let tries = 0;
    const end = (ok, msg) => { input.readOnly = true; finish(ok, msg); feedback.prepend(text('p', `Usłyszane: ${word}. Po polsku: ${meaning}.`)); };
    const check = () => {
      if (answered || !input.value.trim()) return;
      if (correct({ type: 'type', options: [word] }, input.value)) return end(!tries, tries ? 'Udało się z podpowiedzią.' : '');
      if (++tries === 3) return end(false);
      const parts = word.split(' ');
      note.textContent = tries === 1 ? `Jeszcze nie. Słów: ${parts.length}, zaczyna się na „${word[0]}”.` : `Jeszcze nie. Początek: „${word.slice(0, Math.ceil(word.length / 2))}…”`;
    };
    input.onkeydown = e => { if (e.key === 'Enter' && !answered) { e.preventDefault(); e.stopPropagation(); check(); } };
    setTimeout(() => { speak(word, lang); input.focus(); }, 300);
    body = [box('modes', btn('🔊 Odtwórz', () => speak(word, lang), 'primary'), btn('Wolniej', () => speak(word, lang, 0.55))), input, btn('Sprawdź', check, 'primary'), btn('Pokaż odpowiedź', () => { if (!answered) end(false); }), note];
  } else if (q.hang) {
    const word = right.split('/')[0], base = c => c.normalize('NFD')[0].toLowerCase(), isLetter = c => /\p{L}/u.test(c);
    const used = new Set(); let errors = 0;
    title = `Zgadnij: ${q.q.split(': ').pop()}`;
    const sky = box('sky'); sky.innerHTML = `<svg viewBox="0 0 320 170" aria-hidden="true"><path class="ground" d="M0 160q40-10 80 0t80 0t80 0t80 0"/><g class="glider"><g transform="translate(150 24) scale(1.7)">${PLANE.replace(/<\/?svg[^>]*>/g, '')}</g></g></svg>`;
    const slots = box('slots'), keys = box('keys'), lives = text('p', 'Pozostało prób: 6', 'lives');
    const draw = all => slots.replaceChildren(...[...word].map(c => text('span', !isLetter(c) ? c : all || used.has(base(c)) ? c : '', isLetter(c) ? 'slot' : 'gap')));
    keys.append(...'abcdefghijklmnopqrstuvwxyz'.split('').map(k => {
      const b = btn(k, () => {
        if (answered || used.has(k)) return;
        used.add(k); b.disabled = true;
        const hit = [...word].some(c => base(c) === k); b.className = hit ? 'key hit' : 'key miss';
        if (!hit) { errors++; lives.textContent = `Pozostało prób: ${6 - errors}`; sky.querySelector('.glider').style.transform = `translate(${(errors % 2 ? 1 : -1) * 18}px, ${errors * 17}px)`; }
        draw();
        const won = [...word].every(c => !isLetter(c) || used.has(base(c)));
        if (won || errors === 6) { draw(true); sky.classList.add(won ? 'safe' : 'crash'); finish(won); }
      }, 'key');
      b.dataset.k = k; return b;
    }));
    draw();
    body = [text('p', 'Odgadnij tłumaczenie polskiego słowa. Klikaj litery lub wpisuj je z klawiatury. Masz 6 błędów, zanim samolocik wyląduje.', 'help'), sky, lives, slots, keys];
  } else if (q.type === 'order') {
    title = `Ułóż zdanie: ${q.q}`;
    const line = box('line'), pool = box('modes');
    const check = btn('Sprawdź', () => { if (answered) return; if (pool.children.length) { note.textContent = 'Najpierw użyj wszystkich słów.'; return; } note.textContent = ''; const ok = correct(q, [...line.children].map(b => b.textContent).join(' ')), all = right.split(' ');
      if (ok) { check.disabled = true; return finish(!tries, tries ? 'Udało się z podpowiedzią. To zdanie wróci do powtórki.' : ''); }
      const shown = 2 + tries++;
      if (shown >= all.length) { check.disabled = true; return finish(false); }
      note.textContent = `Jeszcze nie. Podpowiedź: ${all.slice(0, shown).join(' ')} …`; pool.append(...line.children); }, 'primary');
    let tries = 0;
    const tiles = right.split(' '); if (!/^(I|I'm|London|Rome|Madrid|Anna)$/.test(tiles[0])) tiles[0] = tiles[0].toLowerCase();
    let words = shuffle(tiles); if (words.join(' ') === tiles.join(' ')) words.reverse();
    pool.append(...words.map(w => { const b = btn(w, () => { if (!answered) (b.parentNode === pool ? line : pool).append(b); }, 'word'); b.lang = lang; drag(b, line); return b; }));
    body = [line, pool, check, btn('Pokaż odpowiedź', () => { if (answered) return; if (!pool.children.length && correct(q, [...line.children].map(b => b.textContent).join(' '))) return check.click(); check.disabled = true; finish(false); }), note];
  } else if (q.type === 'type') {
    const input = el('input', { ariaLabel: 'Twoja odpowiedź', placeholder: 'Wpisz tłumaczenie', autocomplete: 'off', spellcheck: false });
    let tries = 0;
    const check = () => {
      if (answered || !input.value.trim()) return;
      if (correct(q, input.value)) { input.readOnly = true; said = right.split('/').find(o => correct({ ...q, options: [o] }, input.value)) || said; return finish(!tries, tries ? `Udało się z podpowiedzią. Poprawna pisownia: ${said}.` : ''); }
      const word = right.split('/')[0];
      if (++tries === 3) { input.readOnly = true; return finish(false); }
      note.textContent = tries === 1 ? `Jeszcze nie. Podpowiedź: zaczyna się na „${word[0]}”, liter: ${word.replace(/[^\p{L}]/gu, '').length}.` : `Jeszcze nie. Początek odpowiedzi: „${word.slice(0, Math.max(2, Math.ceil(word.length / 2)))}…”`;
      input.select();
    };
    input.onkeydown = e => { if (e.key === 'Enter' && !answered) { e.preventDefault(); e.stopPropagation(); check(); } };
    setTimeout(() => input.focus(), 150);
    body = [input, btn('Sprawdź', check, 'primary'), btn('Pokaż odpowiedź', () => { if (!answered) { input.readOnly = true; finish(false); } }), note];
  } else {
    const answers = shuffle(q.options.map((t, n) => ({ t, ok: n === q.answer })));
    let tries = 0;
    const hint = text('p', '', 'hint'); hint.role = 'status';
    const answer = q.options[q.answer], safe = q.why.split(answer).length > 1 && answer.length > 1 ? q.why.split(answer).join('…') : q.why.replace(new RegExp(`(?<!\\p{L})${answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu'), '…');
    const reveal = () => opts.forEach((b, m) => { b.ariaDisabled = true; if (answers[m].ok) b.classList.add('good'); });
    const opts = answers.map((a, n) => btn(`${n + 1}  ${a.t}`, e => {
      if (answered || e.currentTarget.disabled) return;
      if (a.ok) { reveal(); hint.textContent = ''; return finish(!tries, tries ? `Udało się z podpowiedzią. ${q.why}` : ''); }
      e.currentTarget.classList.add('bad'); e.currentTarget.disabled = true;
      if (++tries === 3) { reveal(); hint.textContent = ''; return finish(false); }
      hint.textContent = tries === 1 ? `Jeszcze nie. Podpowiedź: ${safe}` : 'Jeszcze nie. Zostały dwie odpowiedzi, przeczytaj zdanie jeszcze raz.';
    }, 'option'));
    const quoted = q.q.match(/^(?:Co znaczy|Przeciwieństwo słowa) „(.+?)”/), polish = /^(Co znaczy|Przeciwieństwo|Jak powiedzieć|Które|Która|Uzupełnij)/.test(q.q);
    const say = quoted ? quoted[1] : polish ? '' : q.q;
    body = [...(say ? [btn('Posłuchaj', () => speak(say, lang))] : []), ...opts, hint, btn('Pokaż odpowiedź', () => { if (!answered) { reveal(); hint.textContent = ''; finish(false); } })];
  }
  keep(i);
  view(banner(), bar, meta, el('h2', { textContent: title, lang: q.type ? 'pl' : lang }), ...body, feedback);
}
function summary() {
  const { list, ok, missed, key: setKey } = set; set = null; write('resume', null);
  fly(ok === list.length ? 12 : 4);
  if (!list[0].hang) {
    write('done', read('done', read('history', []).length) + 1);
    write('history', [...read('history', []), { d: day(), lang, level, ok, n: list.length }].slice(-100));
  }
  const stars = ok >= list.length * .9 ? 3 : ok >= list.length * .6 ? 2 : ok >= list.length * .3 ? 1 : 0;
  const passport = box('passport', box('visa', text('small', 'Studio Lingua · pieczątka'), text('strong', CITY[lang][LEVELS.indexOf(level)]), text('small', new Date().toLocaleDateString('pl-PL'))),
    box('', el('div', { className: 'stars', textContent: '★'.repeat(stars) + '☆'.repeat(3 - stars), ariaLabel: `${stars} z 3 gwiazdek` }), text('h2', `Wynik: ${ok} z ${list.length}`), text('span', `${LANGS[lang]}, poziom ${level.toUpperCase()}`)));
  view(passport, el('p', { textContent: missed.length ? 'Błędne odpowiedzi możesz od razu powtórzyć.' : 'Cały zestaw bezbłędnie. Świetna robota.' }),
    btn('Następny zestaw', () => { if (!setKey) return start(); const [, , m, n] = setKey.split(':'); picker(m, Number(n) + 1); }, 'primary'), ...(missed.length ? [btn('Powtórz błędne', () => start(missed))] : []), btn('Zmień poziom lub język', home));
}

$('#lang').append(...Object.entries(LANGS).map(([v, t]) => new Option(t, v)));
$('#level').append(...LEVELS.map(v => new Option(v.toUpperCase(), v)));
$('#lang').onchange = $('#level').onchange = () => { if (!leave()) { $('#lang').value = lang; $('#level').value = level; return; } choose($('#lang').value, $('#level').value); home(); };
$('#home').onclick = e => { e.preventDefault(); if (leave()) home(); };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (!leave()) return; $('nav').classList.remove('open'); ({ home, stats: statsView, profile, jezyki: jump('jezyki'), cwiczenia: jump('cwiczenia'), zadania: jump('zadania'), terms: () => page('terms'), privacy: () => page('privacy') })[b.dataset.go](); });
$('#burger').onclick = () => $('nav').classList.toggle('open');
const theme = t => { document.documentElement.dataset.theme = t; global('theme', t); };
theme(global('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#theme').onclick = () => theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
addEventListener('keydown', e => {
  if (!set || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return;
  if (/^[a-z]$/i.test(e.key) && e.target.tagName !== 'INPUT') $(`.key[data-k="${e.key.toLowerCase()}"]`)?.click();
  if (/^[1-4]$/.test(e.key)) document.querySelectorAll('.option')[e.key - 1]?.click();
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') $('.next')?.click();
});
addEventListener('sl-save-error', () => {
  if (!$('.savewarn')) document.body.prepend(text('p', 'Uwaga: przeglądarka nie zapisuje danych. Postępy mogą przepaść.', 'savewarn'));
});
addEventListener('popstate', e => {
  if (!leave()) return history.pushState({ v: 'play' }, '');
  ({ stats: statsView, profile, terms: () => page('terms'), privacy: () => page('privacy') }[e.state?.v] || home)();
});
addEventListener('unhandledrejection', e => {
  if (e.reason?.name !== 'LoadError') return;
  set = null; game = false;
  view(text('h1', 'Nie udało się wczytać zadań'), text('p', 'Sprawdź połączenie z internetem i spróbuj ponownie.'), btn('Spróbuj ponownie', () => location.reload(), 'primary'));
});
history.replaceState({ v: 'home' }, '');
choose(lang, level); chip(); home();

let shownDay = day();
const newDay = () => { if (day() === shownDay) return; shownDay = day(); if ($('#cwiczenia')) home(); };
setInterval(newDay, 30000);
addEventListener('visibilitychange', newDay);
