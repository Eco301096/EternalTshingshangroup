'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
process.chdir(path.resolve(__dirname,'..'));
global.window=global;
require('../assets/js/search');
require('../data/vocabulary-data');
require('../data/vocabulary-usage-complete');
const base=TSINGSHAN_VOCAB_DATA.vocabulary,extra=require('../data/advanced.json'),chars=require('../data/characters.json');
const index=VocabIndex.build(base,extra,chars);
index.hydrate(TSINGSHAN_VOCAB_USAGE);
assert.equal(base.length,5001);
assert.equal(extra.advanced.length,5600);
assert.equal(index.ids.size,base.length+extra.advanced.length+extra.additional.length);
assert.equal(index.list.length,8921);
for(const [i,w] of extra.advanced.entries()){
 assert.equal(w.number,i+1);assert.equal(w.level,'HSK7-9');
 assert.ok(w.sourcePage>=1&&w.sourcePage<=80);
 assert.ok(/^\p{Script=Han}+$/u.test(w.hanzi)&&w.pinyin&&!/[ı㬵]/.test(w.hanzi+w.pinyin),w.hanzi);
 assert.ok(w.indonesia.trim()&&w.pos.trim()&&w.review,w.hanzi);
 assert.ok(index.ids.get(w.id).levels.includes('HSK7-9'));
}
for(const w of index.list){
 assert.ok(w.traditional&&w.pinyin&&w.pos&&w.indonesia,w.hanzi);
 assert.ok([...w.hanzi].every(z=>chars[z]?.strokes&&chars[z]?.radical),w.hanzi);
 if(!w.review)assert.ok(w.uses.length,w.hanzi);
}
for(const [s,h] of [['货','货'],['貨','货'],['與','与'],['愛護','爱护'],['kerja','工作'],['pekerja','工人'],['mengerjakan','做'],['ni3 hao3','你好'],['nihao','你好'],['nǐ hǎo','你好'],['xiāo','削']]){
 const a=index.search(s);if(s==='xiāo')assert.ok(a.some(w=>w.hanzi===h));else assert.equal(a[0]?.hanzi,h,s);
}
assert.equal(index.search('货').slice(0,11).map(w=>w.hanzi).join(' '),'货 货物 货币 售货 退货 送货 发货 货款 卸货 交货 百货');
assert.ok(index.search('',{radical:'贝'}).some(w=>w.hanzi==='货'));
assert.ok(index.search('',{pos:'Idiom'}).length>150);
assert.equal(index.search('',{level:'HSK7-9'}).length,5585);
assert.ok(index.search('广场在城市的中心').some(w=>w.hanzi==='中心'));
assert.deepEqual([...new Set(index.terms.get('与').uses.map(x=>x.bacaan))],['yǔ','yù','yú']);
assert.equal(index.terms.get('担').sources.map(w=>w.pinyin).join(','),'dān,dàn');
assert.ok(index.terms.get('能力').related.length>=22);
assert.ok(index.terms.get('爱护').indonesia.includes('melindungi'));
assert.ok(!index.terms.get('爱护').indonesia.includes('merokok'));
assert.ok(!fs.readdirSync('audio').some(s=>/^HSK6.*\.mp3$/i.test(s)));
assert.ok(!fs.readdirSync('pdf').some(s=>/^HSK6.*soal\.pdf$/i.test(s)));
assert.equal(fs.readdirSync('pdf').filter(s=>/^HSK6.*jawaban\.pdf$/i.test(s)).length,6);
assert.ok(!/HSK6-H6\d+-(audio\.mp3|soal\.pdf)/.test(fs.readFileSync('arsip-hsk6.html','utf8')));
assert.equal(fs.readFileSync('index.html','utf8'),fs.readFileSync('TSINGSHAN_MANDARIN_HSK1_6.html','utf8'));
console.log('PASS',index.list.length,'headwords, all source rows, pronunciation, search, filters, examples and archive');
