// Generated at build time from the same public material used by the study cards.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
globalThis.window = {};
await import('../data/vocabulary-data.js');
await import('../data/vocabulary-usage-complete.js');
const {advanced,additional} = JSON.parse(readFileSync('../data/advanced.json', 'utf8'));
const {TSINGSHAN_VOCAB_DATA: base, TSINGSHAN_VOCAB_USAGE: usage} = window;
const words = Object.create(null), variants = Object.create(null), reverse = Object.create(null);
assert.equal(base.vocabulary.length,5001);
assert.equal(advanced.length,5600);
for (const w of [...base.vocabulary, ...additional, ...advanced]) {
  const {hanzi: h, traditional: tr, id, pinyin, pos, indonesia: meaning} = w;
  const ex = w.example || w.uses?.[0] || usage[h]?.uses?.[0];
  assert.ok(ex?.hanzi && ex.pinyin && ex.indonesia && pos && meaning && pinyin, id);
  (words[h] ??= []).push([id,pinyin,pos,meaning,ex.hanzi,ex.pinyin,ex.indonesia]);
  if (tr && tr !== h) variants[tr] ??= h;
  for(const term of meaning.toLowerCase().split(/[,;/]/).map(x=>x.trim())) {
    if(term && !reverse[term]) reverse[term]=[h,tr || h];
  }
}
const body = JSON.stringify({words,variants,reverse});
const revision = createHash('sha256').update(body).digest('hex').slice(0,16);
writeFileSync('public-index.json',JSON.stringify({revision, words,variants,reverse}));
console.log(Object.keys(words).length,'lema lokal ·', revision);
