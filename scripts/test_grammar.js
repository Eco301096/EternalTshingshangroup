#!/usr/bin/env node
'use strict';
// node scripts/test_grammar.js [prefix ekstrak PDF, misalnya /private/tmp/tsinggrammar]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({window:{}});
for (const name of ['grammar-data', 'grammar-pdf-points', 'grammar-audit']) {
  const file = path.join(__dirname,'..','data',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
const {TSINGSHAN_GRAMMAR_DATA:base, TSINGSHAN_GRAMMAR_PDF_DATA:pdf, TSINGSHAN_GRAMMAR_AUDIT:audit} = context.window;
const patterns = [...base.patterns, ...pdf.patterns, ...audit.patterns];
const byId = new Map();
const totals = {};
function required(value,name) {
  assert.ok(typeof value==='string' && value.trim(), name+' kosong');
  assert.ok(!/https?:\/\/|www\.|^(-|tbd|null|none|undefined)$/i.test(value), name+' memuat tautan atau isian sementara');
}
for (const point of patterns) {
  const id=point.id;
  for (const field of ['id','level','title','pattern','usage','tip']) required(point[field],id+'.'+field);
  assert.match(point.level,/^HSK[1-5]$/);
  assert.ok(!byId.has(id),'ID berulang '+id);
  byId.set(id,point);
  const examples = audit.examples[id] || point.examples;
  assert.ok(Array.isArray(examples) && examples.length>=2, id+' kurang dari dua contoh');
  const seen = new Set();
  for (const [i,example] of examples.entries()) {
    const key=id+'['+i+']';
    for (const field of ['hanzi','pinyin','indonesia']) required(example[field],key+'.'+field);
    const explanation = audit.notes[example.hanzi] || example.explanation;
    required(explanation,key+'.explanation');
    assert.match(example.hanzi,/\p{Script=Han}/u,key);
    assert.match(example.indonesia,/[a-z]/i,key);
    assert.match(example.pinyin,/[a-z]/i,key);
    assert.match(explanation,/[a-z]/i,key);
    const clean=example.hanzi.replace(/[\p{P}\s]/gu,'');
    assert.ok(!seen.has(clean),key+' duplikat');
    seen.add(clean);
  }
  const count = totals[point.level] ||= {pola:0,contoh:0,bab:0};
  count.pola++;
  count.contoh+=examples.length;
}
for (const id of Object.keys(audit.examples)) assert.ok(byId.has(id),'Koreksi tanpa pola '+id);
// Satu baris data per level. Setiap entri mewakili satu nomor bab sesuai urutan PDF.
// 1.4 dan 1.12 hanya memiliki judul di hasil ekstraksi. Pemetaan keduanya bersifat tematis.
const chapters = [
  ['pdf-h1-numbers','pdf-h1-time audit-h1-quarter','pdf-h1-date','g07','g01 g02 g03 g04 g08 g09 g10 g11 g12','g05 g06','pdf-h1-questions audit-h1-count-question','pdf-h1-shide','pdf-h1-bu-mei','pdf-h1-er-liang','pdf-h1-hui-neng','g01 g08 audit-h1-location','pdf-h1-le-summary','pdf-h1-serial'],
  ['pdf-h2-duo audit-h2-duo-question','pdf-h2-dou','pdf-h2-hai','pdf-h2-jiu','pdf-h2-ba-particle','pdf-h2-zhe','pdf-h2-verb-redup','pdf-h2-adj-redup','pdf-h2-cong-li','pdf-h2-yidian-you','pdf-h2-zhen-hen','pdf-h2-guo-le g15 g16 g17','pdf-h2-bie-buyao','pdf-h2-rang','g13 audit-h2-comparison','audit-h2-choice','pdf-h2-kuaiyao','g14','pdf-h2-result','pdf-h2-potential','pdf-h2-degree-quantity audit-h2-degree','audit-h2-quantity','pdf-h2-direction'],
  ['pdf-h3-yinggai audit-h3-yinggai-question','pdf-h3-separable','pdf-h3-wh-extended','pdf-h3-yixia-yihuir','pdf-h3-cai','pdf-h3-cai-jiu','g29','g26 g27 g28','pdf-h3-you-zai-hai','g32','audit-h3-zhe','g24 audit-h3-ba-result','audit-h3-ba-advanced','g25 audit-h3-passive','pdf-h3-yiyang','g34','pdf-h3-rhetorical','pdf-h3-direction-extended audit-h3-directions','g31','pdf-h3-budan','pdf-h3-jiushi','g30','pdf-h3-zhiyou-cai','pdf-h3-yi-bu','g33','g23'],
  ['pdf-h4-bing','pdf-h4-que','pdf-h4-tongguo audit-h4-pass','pdf-h4-you audit-h4-origin','pdf-h4-er','pdf-h4-shi','pdf-h4-measure-actions','pdf-h4-yiwei-renwei','pdf-h4-ling','pdf-h4-jishi-anshi','pdf-h4-benlai-yuanlai','pdf-h4-quan','pdf-h4-duiyu-guanyu','pdf-h4-wangwang','pdf-h4-jiyou','pdf-h4-bushier','pdf-h4-lian-geng','pdf-h4-jinguan','pdf-h4-fouze','pdf-h4-buguan','pdf-h4-zhiyao','pdf-h4-jiran','pdf-h4-jishi','pdf-h4-zaiye'],
  ['pdf-h5-suo','pdf-h5-ling','pdf-h5-pai','pdf-h5-buru','pdf-h5-yu audit-h5-yu','audit-h5-chao','pdf-h5-direction-preps','pdf-h5-sudden','pdf-h5-yiji-he','pdf-h5-bian','pdf-h5-yizhi','pdf-h5-duokui','pdf-h5-busy','pdf-h5-faner','pdf-h5-ningke','g40','pdf-h5-wanyi','audit-h5-xingkui','pdf-h5-chufei','pdf-h5-napa','pdf-h5-wei-suo']
];
for (const [index,entries] of chapters.entries()) {
  const level=index+1;
  assert.equal(entries.length,[14,23,26,24,21][index]);
  const expected=entries.map((_,i)=>level+'.'+(i+1));
  if (process.argv[2]) {
    const extracted = fs.readFileSync(process.argv[2]+level+'.txt','utf8');
    const actual = [...extracted.matchAll(/^([1-5]\.\d+)(?=\D)/gm)].map(m=>m[1]);
    assert.deepEqual(actual,expected,'Periksa urutan dan nomor bab HSK '+level);
  }
  for (const [chapter,entry] of entries.entries()) {
    for (const id of entry.split(' ')) assert.equal(byId.get(id)?.level,'HSK'+level,expected[chapter]+' '+id);
    totals['HSK'+level].bab++;
  }
}
console.table(totals);
console.log('Lulus pemeriksaan struktur.',chapters.flat().length,'bab terpetakan,',patterns.length,'pola,',Object.values(totals).reduce((n,t)=>n+t.contoh,0),'contoh.');
