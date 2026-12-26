// Uruchomienie w folderze projektu: node --test tests/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { valid, correct } = await import('../api.js');
const { pickSet, progress, record } = await import('../storage.js');
const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const LANGS = ['en', 'it', 'es'], LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

test('wszystkie banki zadań są poprawne', () => {
  const extra = json('extra.json');
  for (const l of LANGS) for (const v of LEVELS) {
    const mc = json(`data/${l}/${v}.json`), more = extra[`${l}-${v}`];
    mc.forEach(q => assert.ok(valid(q), q.id));
    more.forEach(q => assert.ok(['order', 'type'].includes(q.type) && q.q && q.options[0], q.id));
    const all = [...mc, ...more];
    assert.equal(new Set(all.map(q => q.id)).size, all.length, `powtórzone id ${l}-${v}`);
    assert.equal(new Set(all.map(q => q.q)).size, all.length, `powtórzone polecenie ${l}-${v}`);
  }
});
test('sprawdzanie odpowiedzi', () => {
  assert.ok(correct({ type: 'type', options: ['city/town'] }, ' Town '));
  assert.ok(correct({ type: 'type', options: ['house'] }, 'a house'));
  assert.ok(!correct({ type: 'order', options: ['I am here'] }, 'am I here'));
});
test('zestaw ma najwyżej 15 zadań i nie powtarza zrobionych', () => {
  const bank = Array.from({ length: 20 }, (_, i) => ({ id: 'q' + i }));
  const first = pickSet(bank, progress('t'));
  first.forEach(q => record('t', q.id, true));
  const second = pickSet(bank, progress('t'));
  assert.equal(first.length, 15);
  assert.equal(second.length, 5);
});
test('rozsypanka przyjmuje dopuszczalne szyki', () => {
  const q = { type: 'order', options: ['He bought a car yesterday|x'] };
  assert.ok(correct(q, 'Yesterday he bought a car'));
  assert.ok(!correct(q, 'He yesterday bought a car'));
});
