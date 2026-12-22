'use strict';
// Headless checks with a controllable clock and isolated in-memory learner profile.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=name=>fs.readFileSync(path.resolve(root,name),'utf8');
const nodes=new Map(),store=new Map();
let now=Date.UTC(2026,1,1),interval=0;
class Element {
 constructor(tag='div'){
  this.tag=tag;this.value='';this.children=[];this.dataset={};this.paused=true;
  const s=new Set();this.classList={contains:c=>s.has(c),remove:c=>s.delete(c),add:c=>s.add(c),toggle:(c,t)=>t?s.add(c):s.delete(c)};
 }
 set innerHTML(v){this.content=v;this.children=[];if(this.tag==='select')this.value=v.match(/value="([^"]+)"/)?.[1]||''}
 get innerHTML(){return this.content||''}
 set id(v){nodes.set('#'+v,this)}
 setAttribute(){}removeAttribute(){}scrollIntoView(){}load(){}pause(){this.paused=true}
 querySelectorAll(){return []}
 appendChild(c){this.children.push(c)}
 append(...cs){this.children.push(...cs)}
 addEventListener(ev,fn){this['on'+ev]=fn}
}
function get(selector){
 if(!nodes.has(selector))nodes.set(selector,new Element(selector==='#partSelect'?'select':'div'));
 return nodes.get(selector);
}
const document={body:{style:{}},querySelector:get,querySelectorAll:()=>[],createElement:t=>new Element(t),addEventListener(){}};
const window={addEventListener(){},scrollTo(){},matchMedia:()=>({matches:true}),TsingshanStorage:{getLocal:k=>store.get(k),setLocal:(k,v)=>store.set(k,v),backupKey(){}}};
const context=vm.createContext({document,window,console,confirm:()=>true,Date:class extends Date{static now(){return now}},setInterval:()=>++interval,clearInterval(){},setTimeout:()=>1,clearTimeout(){}});
vm.runInContext(source('data/exam-catalog.js'),context);
const catalog=window.TSINGSHAN_EXAM_CATALOG;
for(const p of catalog.packages)vm.runInContext(source(p.dataFile),context);
const inspect='window.test={state,startSetup,beginSection,resumeSection,move,finishSection,loadStored,renderReview,renderExamMistakes,deriveArrangeOrder,arrangeTokens,isArrangeQuestion,isHanziChoiceQuestion,updateClock,clockSnapshot,store,renderDashboard,renderQuestion};';
vm.runInContext(source('assets/js/exam.js').replace('window.TsingshanApp={',inspect+'window.TsingshanApp={'),context);
const app=window.test,state=app.state,expect={HSK2:[25,25,10,25,10],HSK3:[30,30,10,30,20],HSK4:[32,32,6,30,25],HSK5:[35,35,2,35,40]};
async function run(){
 assert.equal(catalog.packages.length,23);
 for(const p of catalog.packages){
  const [l,r,w,rt,wt]=expect[p.level];
  const pkg=window.TSINGSHAN_EXAM_PACKAGES[p.code],before=JSON.stringify(pkg);
  state.packageCode=p.code;
  app.renderDashboard();
  await app.startSetup('simulation');
  assert.equal(get('#partSelect').value,'target');
  assert(get('#simulationSummary').innerHTML.includes(rt+' menit'));
  app.beginSection();
  assert.equal(state.questions.length,l+r+w);
  assert.equal(new Set(state.questions.map(q=>q.number)).size,l+r+w);
  const sections=section=>state.questions.filter(q=>q.section===section);
  assert.equal(sections('listening').length,l);
  assert.equal(sections('listening').at(-1).number,l);
  assert.equal(sections('reading').length,r);
  const writing=sections('writing');assert.equal(writing.length,w);
  for(const q of writing){
   assert.equal(app.isArrangeQuestion(q)||app.isHanziChoiceQuestion(q),['HSK2','HSK3'].includes(p.level));
   if(p.level==='HSK2'){
    assert(q.extra&&app.isArrangeQuestion(q));
    for(const a of q.acceptedAnswers)assert.equal(app.deriveArrangeOrder(q,a).length,app.arrangeTokens(q).length);
   }
   if(p.level==='HSK5')assert(q.manualReview&&q.multiline);
  }
  app.move(l-1);
  assert.equal(get('#questionCard').children.at(-1).children.at(-1).textContent,'Lanjut Membaca →');
  get('#examAudio').paused=false;
  app.move(1);assert(get('#examAudio').paused);
  assert.equal(get('#targetClock').textContent,'Sisa waktu '+rt+':00');
  now+=31000;app.updateClock();
  assert.equal(get('#targetClock').textContent,'Sisa waktu '+(rt-1)+':29');
  app.move(r);
  assert.equal(get('#targetClock').textContent,'Sisa waktu '+wt+':00');
  now+=60000;app.store();
  assert.equal(app.loadStored().active.clock.writing,60000);
  await window.TsingshanApp.setView('dashboard');
  now+=180000;
  await app.startSetup('simulation');app.resumeSection();
  assert.equal(get('#targetClock').textContent,'Sisa waktu '+(wt-1)+':00');
  app.move(-1);assert.equal(get('#targetClock').textContent,'Sisa waktu '+(rt-1)+':29');
  now+=rt*60000;app.updateClock();
  assert(get('#targetClock').textContent.includes('habis'));assert(!state.submitted);
  for(const q of state.questions)state.answers[q.number]=q.type==='choice'?q.answer:q.manualReview?'示例':(q.acceptedAnswers?.[0]||q.answerText);
  for(const q of writing)if(app.isArrangeQuestion(q))state.arrangeOrders[q.number]=app.deriveArrangeOrder(q,state.answers[q.number]);
  app.finishSection(true);
  const result=app.loadStored().results.target;
  assert.equal(result.score100,100);assert.equal(result.allTotal,l+r+w);
  assert.equal(result.manualTotal,['HSK4','HSK5'].includes(p.level)?2:0);
  await app.renderReview('target');
  assert.equal(get('#reviewArea').innerHTML.split('<details').length-1,l+r+w);
  if(p.level==='HSK2')assert(get('#reviewArea').innerHTML.includes('Kunci latihan'));
  await app.startSetup('simulation');get('#partSelect').value='all';get('#partSelect').onchange();app.beginSection();
  assert.equal(state.questions.length,pkg.questions.length);
  assert.equal(state.questions.some(q=>q.extra),false);
  app.finishSection(true);
  assert.equal(app.loadStored().results.target.score100,100);
  assert.equal(app.loadStored().results.simulation.allTotal,pkg.questions.length);
  await app.startSetup('writing');app.beginSection();
  assert.equal(state.questions.length,p.level==='HSK2'?10:pkg.questions.filter(q=>q.section==='writing').length);
  app.finishSection(true);await app.renderExamMistakes();
  if(p.level==='HSK2')assert(get('#reviewArea').innerHTML.includes('Kunci latihan'));
  assert.equal(JSON.stringify(pkg),before);
 }
 console.log('PASS: 23 paket, jumlah dan jenis soal, penunjuk audio, jam per bagian, lanjut, mode asli, hasil, tinjauan, dan bank kesalahan.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
