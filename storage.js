export const MAX_QUESTIONS_PER_SET = 15;
export const global = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('sl:' + k)); localStorage.setItem('sl:' + k, JSON.stringify(v)); } catch { if (v !== undefined) globalThis.dispatchEvent?.(new Event('sl-save-error')); return null; } };
const scope = () => { const id = global('user'); return id ? `u:${id}:` : ''; };
export const read = (k, d) => { try { return JSON.parse(localStorage.getItem('sl:' + scope() + k)) ?? d; } catch { return d; } };
export const write = (k, v) => { try { localStorage.setItem('sl:' + scope() + k, JSON.stringify(v)); } catch { globalThis.dispatchEvent?.(new Event('sl-save-error')); } };
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const progress = key => read(key, { seen: [], mastered: [], weak: [] });
export const pickSet = (bank, p) => shuffle(bank.filter(q => !p.seen.includes(q.id))).slice(0, MAX_QUESTIONS_PER_SET);
export function record(key, id, ok) {
  const p = progress(key), add = (a, on) => on ? [...new Set([...a, id])] : a.filter(x => x !== id);
  write(key, { seen: add(p.seen, true), mastered: add(p.mastered, ok), weak: add(p.weak, !ok) });
}
export const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv'); };
export function streak() { const days = read('days', {}); let i = days[day()] ? 0 : 1, n = 0; while (days[day(i++)]) n++; return n; }
export async function hash(text) { if (!globalThis.crypto?.subtle) return 'x' + [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
