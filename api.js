import { read, write } from './storage.js';
export const valid = q => q && typeof q.id === 'string' && typeof q.q === 'string' && Array.isArray(q.options)
  && new Set(q.options).size === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 && typeof q.why === 'string';
export async function loadBank(lang, level) {
  const get = async url => { try { const r = await fetch(url); if (!r.ok) throw 0; return await r.json(); } catch { throw Object.assign(new Error(url), { name: 'LoadError' }); } };
  const [mc, extra] = await Promise.all([get(`data/${lang}/${level}.json`), get('extra.json')]);
  return [...(mc || []).filter(valid), ...(extra?.[`${lang}-${level}`] || [])];
}
export async function translate(text, lang) {
  const key = `tr:${lang}:${text}`, hit = read(key, null);
  if (hit) return hit;
  try {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${lang}|pl`, { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    if (Number(d.responseStatus) !== 200) throw 0;
    write(key, d.responseData.translatedText);
    return d.responseData.translatedText;
  } catch { return 'Tłumaczenie jest teraz niedostępne.'; }
}
globalThis.speechSynthesis?.getVoices();
export function speak(text, lang, rate = 0.85) {
  if (!('speechSynthesis' in window)) return;
  const tag = { en: 'en-GB', it: 'it-IT', es: 'es-ES' }[lang];
  const u = new SpeechSynthesisUtterance(text.replace('___', ', ... ,'));
  const voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith(lang));
  const voice = voices.find(v => /natural|online|google/i.test(v.name)) || voices.find(v => v.lang === tag) || voices[0];
  u.lang = voice?.lang || tag; if (voice) u.voice = voice; u.rate = rate;
  speechSynthesis.cancel();
  // cicha rozgrzewka, żeby nie ginęła pierwsza sylaba
  const warm = new SpeechSynthesisUtterance('a'); warm.volume = 0; warm.lang = u.lang;
  setTimeout(() => { speechSynthesis.speak(warm); speechSynthesis.speak(u); }, 200);
}
const clean = t => t.toLowerCase().replace(/[.,!?¿¡]/g, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const bare = t => clean(t).replace(/^(the |a |an |il |lo |la |el |un |una |uno |l')/, '');
// akcenty są opcjonalne, ale ñ to osobna litera
const soft = t => bare(t).normalize('NFD').replace(/[\u0300-\u0302\u0308]/g, '').normalize('NFC');
// określenie czasu może stać na początku albo na końcu zdania
const TIMES = ['yesterday', 'today', 'tomorrow', 'now', 'a year ago', 'last year', 'ieri', 'oggi', 'domani', 'adesso', 'un anno fa', "l'anno scorso", 'ayer', 'hoy', 'mañana', 'ahora', 'hace un año', 'el año pasado'];
const moved = s => TIMES.flatMap(t => s.endsWith(' ' + t) ? [`${t} ${s.slice(0, -t.length - 1)}`] : s.startsWith(t + ' ') ? [`${s.slice(t.length + 1)} ${t}`] : []);
const orders = q => q.options[0].split('|').map(clean).flatMap(s => [s, ...moved(s)]);
export const correct = (q, given) => q.type === 'order' ? orders(q).includes(clean(given)) : q.options[0].split('/').some(o => soft(o) === soft(given));
