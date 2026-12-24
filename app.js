t
App
 · JS
import { read, write, shuffle, progress, pickSet, record, global, day, streak, hash } from './storage.js';
import { loadBank, translate, speak, correct } from './api.js';
const $ = s => document.querySelector(s), app = $('#app');
const LANGS = { en: 'Angielski', it: 'Włoski', es: 'Hiszpański' }, LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
let { lang, level } = read('last', { lang: 'en', level: 'a1' }), set = null, ticket = 0, mode = 'all';
const key = (l = lang) => `${l}:${level}`;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const btn = (text, onclick, className = '') => el('button', { textContent: text, onclick, className });
const view = (...nodes) => { const draw = () => { app.replaceChildren(...nodes); globalThis.scrollTo?.(0, 0); }; document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(draw) : draw(); };
const who = () => (global('users') || []).find(u => u.id === global('user'));
const chip = () => { $('#who').textContent = who()?.name || 'Zaloguj'; };
const ART = {
  en: '<path d="M40 110V40h24v70M44 40l8-28 8 28M70 110V70h50v40M82 110V85m14 25V85m14 25V85"/><circle cx="52" cy="54" r="8"/>',
  it: '<path d="M15 110V50q60-30 110 0v60M15 72q55-20 110 0M30 110V90q8-14 16 0v20M62 110V86q8-14 16 0v20M94 110V90q8-14 16 0v20"/>',
  es: '<circle cx="105" cy="32" r="16"/><path d="M20 110V55h70v55M30 110V85q10-18 20 0v25M60 110V85q10-18 20 0v25M20 55l8-20 8 20m38 0 8-20 8 20"/>' };
const PLACE = { en: 'Londyn', it: 'Rzym', es: 'Sewilla' }, HELLO = { en: 'Hello!', it: 'Ciao!', es: '¡Hola!' };
const art = id => el('span', { className: 'art', innerHTML: `<svg viewBox="0 0 140 120" aria-hidden="true">${ART[id]}</svg>` });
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
  const t = ++ticket; set = null; document.body.dataset.lang = lang;
  const data = await overview(); if (t !== ticket) return;
  const today = read('days', {})[day()] || 0, goal = who()?.goal || 15, s = read('stats', { n: 0, ok: 0 });
  const ring = text('i', `${today}/${goal}`, 'ring'); ring.style.setProperty('--p', Math.min(100, 100 * today / goal));
  const go = (m, label, cls) => btn(label, () => { mode = m; start(); }, cls);
  const hero = box('hero', box('', text('h1', `${HELLO[lang]} ${who()?.name || ''}`), text('p', 'Ucz się po trochu, ale codziennie. Wybierz język i zacznij.'), go('all', `Ćwicz: ${LANGS[lang].toLowerCase()} ${level.toUpperCase()}`, 'primary')), ring);
  const cards = data.map(({ id, bank, done, weak }) => {
    const c = btn('', () => { mode = 'all'; choose(id, level); start(); }, 'card'); c.dataset.lang = id; c.disabled = !bank.length;
    c.append(art(id), text('strong', LANGS[id]), text('span', `${PLACE[id]}: opanowane ${done} z ${bank.length}, do powtórki ${weak.length}`), meter(done, bank.length));
    return c;
  });
  const types = [['all', '🎯', 'Mieszany zestaw', 'Wszystko po trochu'], ['choice', '✅', 'Test', 'Wybierz jedną z czterech'], ['order', '🧩', 'Rozsypanki', 'Ułóż zdanie ze słów'], ['type', '✍️', 'Tłumaczenia', 'Wpisz słowo']]
    .map(([m, icon, name, info]) => { const c = go(m, '', 'type'); c.append(text('i', icon), text('strong', name), text('span', info)); return c; });
  const tasks = [[today >= goal, `Odpowiedz dziś na ${goal} zadań (${today}/${goal})`], [read('history', []).some(h => h.d === day()), 'Ukończ dziś jeden zestaw'], [streak() >= 3, `Ucz się 3 dni z rzędu (${Math.min(3, streak())}/3)`]]
    .map(([ok, label]) => text('li', `${ok ? '✅' : '⬜'} ${label}`));
  const section = (id, title, ...kids) => el('section', { id }, text('h2', title), ...kids);
  view(hero, section('jezyki', 'Języki', box('cards', ...cards)), section('cwiczenia', 'Ćwiczenia', box('tiles', ...types)),
    section('zadania', 'Zadania', el('ul', { className: 'panel tasks' }, ...tasks), box('tiles', tile(streak(), 'dni z rzędu'), tile(s.n, 'odpowiedzi'), tile(s.n ? Math.round(100 * s.ok / s.n) + '%' : '0%', 'trafność'), tile(read('done', read('history', []).length), 'ukończone zestawy'))));
}
function page(kind) {
  ++ticket; set = null;
  const P = { terms: ['Regulamin (wersja robocza)', ['Studio Lingua to bezpłatna aplikacja do ćwiczenia języków.', 'Treści mogą zawierać błędy i nie zastępują kursu ani nauczyciela.', 'Profil i postępy są zapisywane w Twojej przeglądarce i mogą zniknąć po wyczyszczeniu jej danych.']],
    privacy: ['Prywatność (wersja robocza)', ['Imię, skrót PIN-u i postępy zostają w przeglądarce.', 'Przycisk „Przetłumacz” wysyła treść pytania do usługi MyMemory.', 'Czcionki są pobierane z Google Fonts, a wymowa zależy od głosów przeglądarki, które mogą działać online.']] }[kind];
  view(text('h1', P[0]), ...P[1].map(t => text('p', t)));
}
const jump = id => async () => { await home(); setTimeout(() => $('#' + id)?.scrollIntoView({ behavior: 'smooth' }), 300); };
async function statsView() {
  const t = ++ticket; set = null; const data = await overview(); if (t !== ticket) return;
  const days = read('days', {}), week = [6,5,4,3,2,1,0].map(i => [day(i), days[day(i)] || 0]), top = Math.max(1, ...week.map(w => w[1]));
  const chart = box('chart', ...week.map(([d, n]) => { const bar = el('i'); bar.style.height = `${100 * n / top}px`; return box('', text('b', n), bar, text('span', d.slice(8) + '.' + d.slice(5, 7))); }));
  const mistakes = () => all.filter(x => x.weak.length).map(({ id, lv, weak }) => box('panel', text('h3', `${LANGS[id]} ${lv.toUpperCase()}: ${weak.length} do powtórki`),
    ...weak.map(q => el('details', {}, text('summary', q.q), text('p', `Poprawnie: ${q.options[q.answer]}. ${q.why}`))),
    btn('Powtórz te pytania', () => { mode = 'all'; choose(id, lv); start(weak.slice(0, 15)); }, 'primary')));
  const all = await Promise.all(Object.keys(LANGS).flatMap(id => LEVELS.map(async lv => {
    const weakIds = progress(`${id}:${lv}`).weak;
    return { id, lv, weak: weakIds.length ? (await loadBank(id, lv)).filter(q => weakIds.includes(q.id)) : [] };
  })));
  if (t !== ticket) return;
  const history = read('history', []).slice(-10).reverse().map(h => text('li', `${h.d}: ${LANGS[h.lang]} ${h.level.toUpperCase()}, wynik ${h.ok}/${h.n}`));
  view(text('h1', 'Twoje postępy'), text('h2', 'Ostatnie 7 dni'), chart,
    text('h2', `Opanowanie, poziom ${level.toUpperCase()}`), ...data.map(x => box('', text('span', `${LANGS[x.id]}: ${x.done} z ${x.bank.length}`), meter(x.done, x.bank.length))),
    text('h2', 'Błędy'), ...(all.some(x => x.weak.length) ? mistakes() : [text('p', 'Nie masz teraz błędów do powtórki.')]),
    text('h2', 'Ukończone zestawy'), history.length ? el('ul', {}, ...history) : text('p', 'Ukończ pierwszy zestaw, a pojawi się tutaj.'));
}
function enter(id) { global('user', id); ({ lang, level } = read('last', { lang: 'en', level: 'a1' })); choose(lang, level); chip(); home(); }
function profile() {
  ++ticket; set = null; const users = global('users') || [], me = who(), msg = text('p', '', 'msg');
  if (me) {
    const goal = el('select', { ariaLabel: 'Cel dzienny' }, ...[15, 30, 45].map(n => new Option(`${n} odpowiedzi dziennie`, n))); goal.value = me.goal;
    goal.onchange = () => global('users', users.map(u => u.id === me.id ? { ...u, goal: +goal.value } : u));
    return view(text('h1', me.name), box('panel', text('h3', 'Cel dzienny'), goal), btn('Zobacz postępy', statsView, 'primary'), btn('Wyloguj', () => enter(null)));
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
  view(text('h1', 'Twój profil'), text('p', 'Profil zapisuje postępy tylko w tej przeglądarce. PIN nie zabezpiecza danych przed osobą z dostępem do komputera, więc nie używaj PIN-u z banku ani telefonu.'),
    box('panel', name, pin, btn('Zaloguj', () => submit(false), 'primary'), btn('Utwórz profil', () => submit(true)), msg));
}
const leave = () => !set || !(set.i || set.touched) || confirm('Przerwać zestaw? Udzielone odpowiedzi zostaną zapisane.');
function choose(l, v) { lang = l; level = v; $('#lang').value = l; $('#level').value = v; write('last', { lang, level }); document.body.dataset.lang = l; }
 
async function start(only) {
  const t = ++ticket, bank = (await loadBank(lang, level)).filter(q => mode === 'all' || (q.type || 'choice') === mode); if (t !== ticket) return;
  if (!bank.length) return view(el('h2', { textContent: 'Ten poziom nie ma jeszcze pytań' }), btn('Wróć i wybierz A1', home, 'primary'));
  const list = only ? shuffle(only) : pickSet(bank, progress(key()));
  if (!list.length) {
    const weak = bank.filter(q => progress(key()).weak.includes(q.id));
    return view(el('h2', { textContent: 'Wszystkie pytania z tego poziomu już za Tobą' }),
      ...(weak.length ? [btn('Powtórz słabe', () => start(weak.slice(0, 15)), 'primary')] : []),
      btn('Zacznij cykl od nowa', () => { write(key(), { ...progress(key()), seen: progress(key()).seen.filter(id => !bank.some(q => q.id === id)) }); start(); }));
  }
  set = { list, i: 0, ok: 0, streak: 0, missed: [] }; question();
}
 
function question() {
  const { list, i } = set, q = list[i], right = q.options[q.answer];
  const bar = el('div', { className: 'bar', ariaLabel: `Pytanie ${i + 1} z ${list.length}` }, ...list.map((_, n) => el('b', { className: n < i ? (set.missed.includes(list[n]) ? 'bad' : 'good') : n === i ? 'now' : '' })));
  const meta = text('p', `Zadanie ${i + 1} z ${list.length}. Trafność ${i ? Math.round(100 * set.ok / i) : 0}%. Seria ${set.streak}.`);
  const feedback = el('div', { role: 'status' }), note = text('p', '');
  let answered = false, said = right.split('/')[0];
  const finish = ok => {
    answered = true; set.touched = true; record(key(), q.id, ok);
    const days = read('days', {}); write('days', { ...days, [day()]: (days[day()] || 0) + 1 });
    const s = read('stats', { n: 0, ok: 0 }); write('stats', { n: s.n + 1, ok: s.ok + ok });
    if (ok) { set.ok++; set.streak++; } else { set.streak = 0; set.missed.push(q); }
    const next = btn(i + 1 < list.length ? 'Dalej' : 'Zobacz wynik', () => { set.i++; set.i < set.list.length ? question() : summary(); }, 'primary next');
    feedback.append(text('p', ok ? `Dobrze. ${q.type === 'type' && right.includes('/') ? 'Poprawne są: ' + right.split('/').join(', ') + '.' : q.why}` : `Nie tym razem. Poprawnie: ${right}. ${q.why}`), ...(q.type ? [btn('Posłuchaj', () => speak(said, lang))] : []), next); next.focus();
  };
  let title = q.q, body;
  if (q.type === 'order') {
    title = `Ułóż zdanie: ${q.q}`;
    const line = box('line'), pool = box('modes');
    const check = btn('Sprawdź', () => { if (answered) return; if (pool.children.length) { note.textContent = 'Najpierw użyj wszystkich słów.'; return; } note.textContent = ''; check.disabled = true; finish(correct(q, [...line.children].map(b => b.textContent).join(' '))); }, 'primary');
    let words = shuffle(right.split(' ')); if (words.join(' ') === right) words.reverse();
    pool.append(...words.map(w => { const b = btn(w, () => { if (!answered) (b.parentNode === pool ? line : pool).append(b); }, 'word'); return b; }));
    body = [line, pool, check, note];
  } else if (q.type === 'type') {
    const input = el('input', { ariaLabel: 'Twoja odpowiedź', placeholder: 'Wpisz tłumaczenie', autocomplete: 'off', spellcheck: false });
    const check = () => { if (answered || !input.value.trim()) return; input.readOnly = true; said = right.split('/').find(o => correct({ ...q, options: [o] }, input.value)) || said; finish(correct(q, input.value)); };
    input.onkeydown = e => { if (e.key === 'Enter' && !answered) { e.preventDefault(); e.stopPropagation(); check(); } };
    body = [input, btn('Sprawdź', check, 'primary')];
  } else {
    const answers = shuffle(q.options.map((t, n) => ({ t, ok: n === q.answer })));
    const opts = answers.map((a, n) => btn(`${n + 1}  ${a.t}`, e => {
      if (answered) return;
      opts.forEach((b, m) => { b.ariaDisabled = true; if (answers[m].ok) b.classList.add('good'); });
      if (!a.ok) e.currentTarget.classList.add('bad');
      finish(a.ok);
    }, 'option'));
    body = [btn('Posłuchaj', () => speak(q.q, lang)), btn('Przetłumacz (MyMemory)', async () => { note.textContent = 'Tłumaczę…'; note.textContent = await translate(q.q, lang); }), note, ...opts];
  }
  view(box('scene', art(lang), text('strong', `${LANGS[lang]}, ${level.toUpperCase()}. ${PLACE[lang]}`)), bar, meta, el('h2', { textContent: title }), ...body, feedback);
}
function summary() {
  const { list, ok, missed } = set; set = null;
  write('done', read('done', read('history', []).length) + 1);
  write('history', [...read('history', []), { d: day(), lang, level, ok, n: list.length }].slice(-100));
  view(el('h2', { textContent: `Wynik: ${ok} z ${list.length}` }), el('p', { textContent: missed.length ? 'Błędne odpowiedzi możesz od razu powtórzyć.' : 'Cały zestaw bezbłędnie. Świetna robota.' }),
    btn('Następny zestaw', () => start(), 'primary'), ...(missed.length ? [btn('Powtórz błędne', () => start(missed))] : []), btn('Zmień poziom lub język', home));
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
  if (/^[1-4]$/.test(e.key)) document.querySelectorAll('.option')[e.key - 1]?.click();
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') $('.next')?.click();
});
choose(lang, level); chip(); home();
 