'use strict';
// Exercise the same public dictionary index, templates and handlers used by the browser.
// Time and account state are deterministic. Never call Google APIs or local storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/../'+file,'utf8');
class Element{
 constructor(tag){
  this.tag=tag;this.childNodes=[];this.attrs={};this.dataset={};this.handlers={};
  this.className='';this.classList={add:name=>{this.className+=' '+name}};
 }
 append(...nodes){
  for(const node of nodes){
   assert.ok(node!==false&&node!==undefined&&node!==null,'Unexpected empty text node');
   if(node instanceof Element){
    if(node.parent)node.parent.childNodes=node.parent.childNodes.filter(v=>v!==node);
    node.parent=this;
   }
   this.childNodes.push(node);
  }
 }
 get children(){return this.childNodes.filter(n=>n instanceof Element)}
 get all(){return [this,...this.children.flatMap(n=>n.all)]}
 get textContent(){return this.childNodes.map(n=>n instanceof Element?n.textContent:String(n)).join('')}
 set textContent(v){this.replaceChildren(v)}
 get isConnected(){return this===host||!!this.parent?.isConnected}
 replaceChildren(...nodes){this.children.forEach(n=>n.parent=null);this.childNodes=[];this.append(...nodes)}
 addEventListener(k,fn){this.handlers[k]=fn}
 setAttribute(k,v){this.attrs[k]=String(v)}
 click(){assert.ok(!this.disabled,'Disabled button '+this.textContent);this.handlers.click()}
 change(val){this.value=String(val);this.handlers.change()}
}
const host=new Element('main'),window={},timers=new Map(),saved=[],speech=[];
let login=false,language='id',now=Date.now(),requested,nav;
const vmContext=vm.createContext({window,document:{createElement:tag=>new Element(tag)},
 Date:class extends Date{static now(){return now}},
 setInterval(fn){timers.set(fn,fn);return fn},clearInterval(id){timers.delete(id)}});
for(const file of ['assets/js/search.js','data/vocabulary-data.js','data/vocabulary-usage-complete.js'])vm.runInContext(read(file),vmContext);
const chars=JSON.parse(read('data/characters.json'));
const index=window.VocabIndex.build(window.TSINGSHAN_VOCAB_DATA.vocabulary,JSON.parse(read('data/advanced.json')),chars);
index.hydrate(window.TSINGSHAN_VOCAB_USAGE);
const find=key=>index.terms.get(key),love=find('爱'),book=find('书'),copula=find('是');
const source=[love,book,copula],stats=id=>({wrong:id===love.id?2:0,due:id===book.id?now+15000:0,mastery:0});
window.MD={t:(id,zh)=>language==='id'?id:zh,words:()=>index.list,chars,
 direction:()=>language==='id'?'zh-id':'id-zh',speak:(s,lang)=>speech.push([s,lang]),go:name=>nav=name,open:word=>nav=word.id};
window.Personal={isLoggedIn:()=>login,record:(id,s)=>saved.push({id,...s}),requireLogin:o=>requested=o,
 statsMap:()=>stats,folders:()=>[{id:'study',name:'<folder>',words:source}]};
const exportsForTest='render,stop,question,valid,distinct,eligible,deck,modes,directions,target,structureByWord,patterns,comparisonByWord';
vm.runInContext(read('assets/js/training.js').replace('window.Training={render,stop};','window.Training={'+exportsForTest+'};'),vmContext);
const T=window.Training;
function byName(label,tag='button'){
 const result=host.all.find(n=>n.tag===tag&&n.textContent===label);
 assert.ok(result,'Missing '+tag+' '+label+' on '+host.textContent.slice(0,300));
 return result;
}
const click=s=>byName(s).click();
function select(key,value){
 const row=host.all.find(n=>n.tag==='label'&&n.childNodes[0]===key);
 assert.ok(row,'No selector '+key);const s=row.children[0];
 assert.ok(s.children.some(n=>String(n.value)===String(value)),'Missing option '+value);
 s.change(value);
}
const cfg={level:'all',mode:'meaning',dir:'zh-id',difficulty:4,py:true};
const deck=(opt,src=source)=>T.deck(src,{...cfg,...opt},stats).map(w=>w.hanzi).join(',');
assert.equal(Object.keys(T.modes).length,16);
assert.equal(Object.keys(T.directions).length,9);
assert.equal(deck({mode:'wrong'}),'爱');
assert.equal(deck({due:true}),'爱,是');
assert.equal(deck({weak:true}),'爱,是,书');
assert.equal(deck({mode:'daily'}),deck({mode:'daily'}));
assert.equal(deck({count:1},[book,book,love]),'书');
assert.equal(deck({},[{...book,review:true},{...love,indonesia:''}]),'');
assert.equal(deck({mode:'flash'},[{...book,review:true}]),'书');
const advanced=T.deck(index.list,{...cfg,level:'HSK7-9'});
assert.ok(advanced.length>0&&advanced.every(w=>!w.review&&w.indonesia&&w.levels.includes('HSK7-9')));
assert.equal(T.distinct(love,find('喜欢')),false);
assert.equal(T.distinct(love,{...book,pinyin:love.pinyin}),false);
assert.equal(T.distinct(love,{...book,indonesia:love.indonesia.split(',')[0]}),false);
assert.equal(T.eligible({...love,related:[]},'syn'),false);
assert.equal(T.eligible({...love,related:[]},'ant'),false);
assert.equal(T.eligible({...love,uses:[]},'blank'),false);
assert.equal(T.eligible(book,'order'),false);
for(const [key,s] of T.structureByWord){
 assert.ok(find(key),key);assert.equal(s.z.length,s.i.length);
 assert.ok(s.z.join('').includes(key));assert.equal(T.patterns[s.rule][0].split('|').length,s.z.length);
 assert.equal(T.patterns[s.rule][1].split('|').length,s.z.length);
}
const pool=T.deck(index.list,cfg);
for(const key of T.comparisonByWord.keys())assert.ok(find(key),key);
for(const dir of ['zh-id','id-zh']){
 for(const kind of ['meaning','hanzi','pair','pinyin','listen','blank','ant','syn','radical','grammar','order','compare']){
  const eligible=pool.filter(w=>T.eligible(w,kind,dir));
  assert.ok(eligible.length>0,kind);
  for(const w of eligible.slice(0,30)){
   const q=T.question(w,kind,{...cfg,dir},pool);
   assert.ok(q.answer&&(q.prompt||q.audio),kind+' '+w.hanzi);
   if(kind==='order'){
    assert.equal(q.tokens.join(dir==='zh-id'?'':' '),q.answer);assert.ok(q.explanation.includes(' + '));
   }else{
    assert.ok(q.choices.length>=2&&q.choices.every(Boolean),w.hanzi+' '+kind);
    assert.equal(new Set(q.choices).size,q.choices.length);
    assert.equal(q.choices.filter(v=>v===q.answer).length,1,w.hanzi+' '+kind);
   }
  }
 }
}
console.log('PASS',pool.length,'eligible words,',advanced.length,'HSK 7–9 overlaps,',T.structureByWord.size,'sentence patterns,',T.comparisonByWord.size,'contrasts');
T.render(host,{mode:'flash',folder:'study'});
assert.ok(!host.textContent.includes('<folder>'));
click('Masuk dengan Google');assert.equal(requested.folder,'study');
click('Latihan umum');assert.match(host.textContent,/Kamus umum/);
T.render(host,{mode:'game',words:[love]});select('Jenis latihan','wrong');
click('Masuk dengan Google');assert.equal(requested.review,'wrong');
select('Jenis latihan','meaning');click('Mulai latihan');
click(love.indonesia);click('Lihat hasil');assert.match(host.textContent,/1 \/ 1 · 100%/);
assert.equal(saved.length,0);
click('Ubah pengaturan');click('Pencocokan klasik');assert.equal(nav,'matching');
login=true;
for(const dir of Object.keys(T.directions)){
 T.render(host,{mode:'flash',words:[love]});
 select('Arah belajar',dir);click('Mulai latihan');
 const card=T.target(love,dir);
 if(card.front)assert.ok(host.textContent.includes(card.front));
 else{
  const indo=dir==='id-audio';
  click(indo?'▷ Dengar Indonesia':'▷ Dengar Mandarin');
  assert.equal(speech.at(-1)[1],indo?'id-ID':'zh-CN');
 }
 click('Buka jawaban');
 assert.ok(host.textContent.includes(card.back));
 click('4 · Sudah hafal');assert.equal(saved.at(-1).rating,3);
 assert.equal(saved.at(-1).mode,'flash');assert.equal(saved.at(-1).id,love.id);
}
T.render(host,{mode:'flash',folder:'study'});
assert.ok(host.textContent.includes('<folder> (3)'));
click('Mulai latihan');click('Buka jawaban');click('1 · Belum hafal');
assert.equal(saved.at(-1).correct,false);
click('Akhiri');click('Ulangi kesalahan');click('Buka jawaban');click('2 · Sulit');
assert.equal(saved.at(-1).rating,1);assert.match(host.textContent,/0 \/ 1 · 0%/);
click('Ulangi latihan');click('Buka jawaban');click('3 · Hampir hafal');
assert.equal(saved.at(-1).correct,true);
T.render(host,{mode:'game',words:[love]});select('Jenis latihan','order');click('Mulai latihan');click('Saya siap');
click('爱');click('Batalkan satu');click('我');click('爱');click('妈妈');click('Periksa urutan');
assert.ok(host.textContent.includes('Subjek + Predikat + Objek'));
assert.equal(saved.at(-1).correct,true);click('Lihat hasil');
T.render(host,{mode:'game',folder:'study'});select('Jenis latihan','pair');click('Mulai latihan');
const before=saved.length;
for(const w of source){click(w.hanzi+w.pinyin);click(w.indonesia)}
click('Lihat hasil');assert.equal(saved.length,before+3);
assert.match(host.textContent,/3 \/ 3 · 100%/);
T.render(host,{mode:'game',words:[love]});
select('Jenis latihan','hanzi');select('Durasi','1');click('Mulai latihan');
assert.equal(timers.size,1);now+=61000;for(const fn of timers.values())fn();
assert.equal(timers.size,0);assert.match(host.textContent,/Waktu habis/);
click('Ulangi latihan');assert.equal(timers.size,1);
click('Atur ulang');assert.equal(timers.size,0);
select('Jenis latihan','listen');select('Arah belajar','id-zh');click('Mulai latihan');
click('▷ Dengar Indonesia');assert.equal(speech.at(-1)[1],'id-ID');
click(love.hanzi);assert.equal(saved.at(-1).mode,'game');
assert.equal(saved.at(-1).correct,true);assert.ok(saved.at(-1).duration>=0);
T.stop();assert.equal(timers.size,0);assert.equal(host.textContent,'');
language='zh';
T.render(host,{mode:'game',words:[copula]});select('练习类型','compare');
click('开始练习');click('在');assert.equal(saved.at(-1).correct,false);
click('查看结果');click('重练错词');click('是');assert.equal(saved.at(-1).correct,true);
click('查看结果');assert.match(host.textContent,/练习结果/);
T.render(host,{mode:'game',words:[book]});select('练习类型','grammar');
assert.equal(byName('开始练习').disabled,true);
T.stop();
console.log('PASS 16 modes, 9 flashcard directions, audio dispatch, private folders, guest controls, results, retry, reset, account recording and clock cancellation');
