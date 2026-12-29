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
assert.doesNotMatch(JSON.stringify([base,extra,TSINGSHAN_VOCAB_USAGE]),/https?:\/\//i);
assert.equal(extra.advanced.length,5600);
assert.equal(new Set(extra.advanced.map(w=>w.example.hanzi)).size,5600);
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
// A reading in the heading must have an example in the correct group.
for (const w of index.list.filter(w=>!w.review&&w.pinyin.includes(','))) {
 for(const p of w.pinyin.split(', '))assert.ok(w.uses.some(u=>u.bacaan===p),w.hanzi+' '+p);
 for(const u of w.uses){
  const spoken=u.pinyin.toLowerCase().replace(/\s/g,'');
  if(w.hanzi==='发'&&u.hanzi.includes('头发')&&spoken.includes('tóufa'))continue;
  assert.ok(spoken.includes(u.bacaan),u.hanzi+' '+u.pinyin+' '+u.bacaan);
 }
}
const advanced=extra.advanced;
for(const s of advanced) {
 if(s.example){
  const ex=s.example;
  assert.ok(ex.hanzi.includes(s.hanzi)&&ex.indonesia.trim()&&ex.pinyin.trim(),s.id);
 }
 if(index.terms.get(s.hanzi).sources.filter(v=>v.level==='HSK7-9').length>1)assert.ok(s.example,s.id);
}
for(const [q,h] of [['kandang ternak','圈'],['她有正当的理由','正当'],['粉丝们在剧院门口','粉丝'],['薑','姜'],['鍾','钟'],['鐘','钟']]){
 assert.ok(index.search(q,{level:'HSK7-9'}).some(w=>w.hanzi===h),q);
}
assert.equal(index.terms.get('俩').pinyin,'liǎ');
assert.deepEqual(index.terms.get('担').uses.map(u=>u.bacaan),['dān','dàn']);
assert.equal(index.terms.get('切').uses[0].bacaan,'qiē');
assert.equal(index.terms.get('拧').uses[0].bacaan,'nǐng');
assert.match(advanced[5261].indonesia,/sah/);
assert.ok(index.terms.get('能力').related.length>=22);
assert.ok(index.terms.get('爱护').indonesia.includes('melindungi'));
assert.ok(!index.terms.get('爱护').indonesia.includes('merokok'));
assert.ok(!fs.readdirSync('audio').some(s=>/^HSK6.*\.mp3$/i.test(s)));
assert.ok(!fs.readdirSync('pdf').some(s=>/^HSK6.*soal\.pdf$/i.test(s)));
assert.equal(fs.readdirSync('pdf').filter(s=>/^HSK6.*jawaban\.pdf$/i.test(s)).length,6);
assert.ok(!/HSK6-H6\d+-(audio\.mp3|soal\.pdf)/.test(fs.readFileSync('arsip-hsk6.html','utf8')));
assert.equal(fs.readFileSync('index.html','utf8'),fs.readFileSync('TSINGSHAN_MANDARIN_HSK1_6.html','utf8'));
console.log('PASS',index.list.length,'headwords, all source rows, pronunciation, search, filters, examples and archive');
// All advanced entries must keep their own translated sentence and pronunciation.
const canonical=s=>s.normalize('NFC').toLowerCase().replace(/[\s.'’-]/g,'');
for(const w of extra.advanced){
 const x=w.example;
 assert.ok(x?.hanzi.includes(w.hanzi)&&x.indonesia.trim()&&x.pinyin.trim(),w.id);
 assert.ok(canonical(x.pinyin).includes(canonical(w.pinyin)),w.id+' '+x.pinyin);
 assert.ok(!/[~|]|https?:|undefined/.test(x.hanzi+x.pinyin+x.indonesia),w.id);
 const entry=index.ids.get(w.id);
 assert.ok(entry.uses.length,w.id);
 for(const rel of w.related||[]){
  assert.ok(rel.kata&&rel.kata!==w.hanzi&&rel.catatan&&rel.jenis&&rel.kataPinyin,w.id);
  assert.ok(rel.hanzi.includes(rel.kata)&&rel.pinyin&&rel.indonesia,w.id);
  if(rel.jenis==='Frasa dalam konteks')assert.ok(rel.kata.includes(w.hanzi),w.id);
  assert.ok(canonical(rel.pinyin).includes(canonical(rel.kataPinyin)),w.id+' '+rel.kata);
  assert.ok(entry.related.some(r=>r.hanzi===rel.hanzi),w.id);
 }
}
assert.equal(index.search('树枝随风摆动',{level:'HSK7-9'})[0].hanzi,'摆动');
assert.ok(index.terms.get('旺季').related.some(x=>x.kata==='淡季'&&x.jenis.includes('Antonim')));
assert.ok(index.terms.get('成年').indonesia.includes('dewasa'));
assert.ok(index.terms.get('地道').sources.some(x=>x.level==='HSK7-9'&&x.example.hanzi.includes('一条地道')));
console.log('PASS all 5600 advanced rows and their contextual relations');

const primaryWithPhrase=advanced.find(x=>x.hanzi==='半径');
assert.ok(primaryWithPhrase.related.some(x=>x.kata==='圆的半径'&&x.jenis==='Frasa dalam konteks'));
assert.ok(index.terms.get('旬').indonesia.includes('sepuluh tahun'));
for(const [field,kind] of [['advancedSynonym','Sinonim'],['advancedAntonym','Antonim'],['advancedPhrases','Frasa dalam konteks']]){
 const cards=advanced.filter(w=>index.ids.get(w.id).related.some(r=>r.jenis.startsWith(kind)));
 assert.equal(cards.length,extra.stats[field]);
}
console.log('PASS phrase boundaries, example target and dictionary relationship counters');

for(const row of [...base,...advanced]){
 const word=index.ids.get(row.id);
 assert.ok(word.uses.length&&word.related.some(r=>/^(Sinonim|Antonim|Kolokasi|Frasa)/.test(r.jenis)&&r.hanzi&&r.indonesia),row.id);
}
const fans=index.terms.get('粉丝');
assert.ok(fans.related.some(r=>r.kata==='把粉丝泡软'));
assert.ok(fans.related.some(r=>r.kata==='拥趸'));
assert.ok(!advanced.find(w=>w.id==='hsk79-1168').related.some(r=>r.kata==='拥趸'));
assert.ok(index.terms.get('潜能').related.some(r=>r.kata==='潜力'));
console.log('PASS 10601 HSK source entries with examples and at least one contextual phrase or relationship');
