const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('assets/js/storage.js','utf8');
const store=new Map();
const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
function page(){
 const window={};const context={window,localStorage,navigator:{},console,Promise};
 vm.runInNewContext(source,context);return window.TsingshanStorage;
}
(async()=>{
 let guest=page();guest.setLocal('tsingshan_vocab_hsk16_v2','guest-progress');
 assert(guest.switchScope('alice'));guest.setLocal('tsingshan_vocab_hsk16_v2','still-guest');
 let alice=page();assert.equal(alice.getLocal('tsingshan_vocab_hsk16_v2'),null);alice.setLocal('tsingshan_vocab_hsk16_v2','alice-progress');
 assert(alice.switchScope('bob'));let bob=page();assert.equal(bob.getLocal('tsingshan_vocab_hsk16_v2'),null);bob.setLocal('tsingshan_vocab_hsk16_v2','bob-progress');
 bob.switchScope(null);assert.equal(page().getLocal('tsingshan_vocab_hsk16_v2'),'still-guest');
 page().switchScope('alice');assert.equal(page().getLocal('tsingshan_vocab_hsk16_v2'),'alice-progress');
 console.log('PASS local guest and two account profiles, including old-page writes');

 class El{
  constructor(){this.value='';this.children=[];this.textContent='';this.attrs={};this.className='';this.classList={add(){},remove(){},toggle(){},contains(){return false}}}
  set innerHTML(v){this._innerHTML=v;this.children=[]}get innerHTML(){return this._innerHTML||''}
  setAttribute(k,v){this.attrs[k]=v}appendChild(c){this.children.push(c)}querySelectorAll(){return []}
 }
 const elements=new Map(),get=s=>{if(!elements.has(s))elements.set(s,new El());return elements.get(s)};
 const document={querySelector:get,getElementById:id=>get('#'+id),createElement:()=>new El(),addEventListener(){}};
 let tasks=[],next=0;const context={window:{},document,console,localStorage,navigator:{},setInterval:()=>++next,clearInterval(){},setTimeout:fn=>{tasks.push(fn);return ++next},clearTimeout(){},Date,Map,Set};
 context.window.TsingshanStorage={getLocal:()=>null,setLocal(){},backupKey(){}};
 vm.runInNewContext(fs.readFileSync('data/vocabulary-data.js','utf8'),context);
 let app=fs.readFileSync('assets/js/vocab.js','utf8').replace('window.VocabApp={init,','window.__test={startMatch,pick,getMatch:()=>match};window.VocabApp={init,');
 vm.runInNewContext(app,context);
 get('#matchLevel').value='HSK1';get('#matchMode').value='indonesia';get('#matchCount').value='6';get('#matchGameType').value='memory';
 context.window.__test.startMatch();let match=context.window.__test.getMatch();
 assert.equal(match.cards.length,12);assert(get('#matchGrid').children.every(c=>c.textContent==='?'));
 let a=match.cards[0],b=match.cards.find(c=>c.id===a.id&&c.side!==a.side);
 context.window.__test.pick(a);assert.equal(get('#matchGrid').children.filter(c=>c.textContent!=='?').length,1);
 context.window.__test.pick(b);tasks.shift()();assert.equal(match.matched,1);assert.equal(match.score,100);
 context.window.__test.startMatch();match=context.window.__test.getMatch();a=match.cards[0];b=match.cards.find(c=>c.id===a.id&&c.side!==a.side);
 context.window.__test.pick(a);context.window.__test.pick(b);const stale=tasks.shift();context.window.__test.startMatch();const fresh=context.window.__test.getMatch();stale();assert.equal(fresh.matched,0);
 get('#matchGameType').value='pairs';context.window.__test.startMatch();assert(get('#matchGrid').children.every(c=>c.textContent!=='?'));
 console.log('PASS memory reveal, correct pair, restart race and open matching');
})().catch(e=>{console.error(e);process.exitCode=1});
