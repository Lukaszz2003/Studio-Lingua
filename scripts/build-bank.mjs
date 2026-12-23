// Sprawdza banki pytań: node scripts/build-bank.mjs
import { readFile, readdir } from 'node:fs/promises';
import { valid } from '../api.js';
const root = new URL('../data/', import.meta.url);
for (const lang of await readdir(root)) {
  const ids = new Set(), prompts = new Set();
  for (const file of await readdir(new URL(lang + '/', root))) {
    const items = JSON.parse(await readFile(new URL(`${lang}/${file}`, root), 'utf8'));
    for (const q of items) {
      if (!valid(q) || ids.has(q.id) || prompts.has(q.q)) { console.error('BŁĄD', lang, file, q.id); process.exitCode = 1; }
      ids.add(q.id); prompts.add(q.q);
    }
    console.log(`${lang}/${file}: ${items.length}/400`);
  }
}
