'use strict';
// Isolated browser/storage/Firebase substitutes. No test calls a network service.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const scripts=Object.fromEntries(['storage','sync','personal','auth'].map(name=>[name,fs.readFileSync(__dirname+'/../assets/js/'+name+'.js','utf8')]));
const terms=[['hsk4-0001','能力','kemampuan'],['hsk5-0003','爱护','menjaga'],['hsk7-0001','挨家挨户','dari rumah ke rumah']].map(([id,hanzi,indonesia])=>({id,hanzi,indonesia,pinyin:'',level:'HSK'}));
const database=new Map();
let now=Date.parse('2026-12-19T00:00:00Z');
function element(tag){
 return {tag,textContent:'',value:'',children:[],classList:{add(){},remove(){},toggle(){}},dataset:{},setAttribute(){},showModal(){},focus(){},
  append(...args){for(const el of args){this.children.push(el);el.parentElement=this}},replaceChildren(...args){for(const el of this.children)el.parentElement=null;this.children=[];this.append(...args)},
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(el=>el!==this);this.parentElement=null},
  click(){this.onclick?.()},close(){this.onclose?.()}};
}
function nodes(root){return [root,...root.children.flatMap(nodes)]}
function has(root,text){return nodes(root).some(n=>n.textContent===text)}
function find(root,text){
 const result=nodes(root).find(n=>n.textContent===text);assert.ok(result,'missing '+text);return result;
}
function storage(data){return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}}
async function device(uid,store=new Map(),session=new Map(),online=true){
 const els=new Map(),events=new Map(),alerts=[],actions=[];
 const get=id=>{if(!els.has(id))els.set(id,element(id));return els.get(id)};
 const body=element('body'),document={body,createElement:element,documentElement:{dataset:{},lang:'id'},createTextNode:t=>({...element('text'),textContent:t}),
  getElementById:get,addEventListener:(k,fn)=>events.set(k,fn),querySelectorAll:()=>[]};
 const user=uid?{uid,email:uid+'@example.invalid'}:null,auth={currentUser:user};
 const mock={
  getFirestore:()=>database,serverTimestamp:()=>now,
  doc:(_,a,id,b,key)=>{assert.equal(id,uid);return [a,id,b,key].join('/')},
  async runTransaction(_,fn){
   const writes=[];
   const result=await fn({get:async ref=>{
    if(mock.fail)throw Error('network');
    const data=database.get(ref);return {exists:()=>!!data,data:()=>data}},
    set:(ref,item)=>writes.push([ref,item])});
   for(const [k,v] of writes)database.set(k,v);
   return result;
  },
  writeBatch(){const refs=[];return {delete:ref=>refs.push(ref),commit:async()=>{if(mock.fail)throw Error('network');assert.equal(refs.length,4);refs.forEach(k=>database.delete(k))}}}
 };
 let init;
 const authSdk={GoogleAuthProvider:class{setCustomParameters(){}},getAuth:()=>auth,onAuthStateChanged:(_,cb)=>{init=cb(user)},
  reauthenticateWithPopup:async()=>({user:authSdk.wrong?{uid:'other'}:user}),deleteUser:async()=>{if(authSdk.fail)throw Error('failed');auth.currentUser=null},
  signInWithPopup:async()=>{authSdk.popup=true}};
 const win={TSINGSHAN_FIREBASE_CONFIG:{apiKey:'test',projectId:'project',appId:'test',authDomain:'test.invalid'},
  MD:{byId:id=>terms.find(w=>w.id===id),t:id=>id,go:v=>actions.push(v),practice:x=>actions.push(x),toast:m=>alerts.push(m)},
  addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)};
 const ctx=vm.createContext({window:win,document,Date:class extends Date{static now(){return ++now}},crypto,TextEncoder,
  localStorage:storage(store),sessionStorage:storage(session),location:{protocol:'https:',reload(){}},navigator:{onLine:online},console:{warn(){}},
  setTimeout(){},clearTimeout(){},mock,fakeAuth:authSdk,appSdk:{getApps:()=>[],initializeApp:()=>({})}});
 store.set('tsingshan_profile_scope_v1',uid?'user_'+uid:'guest');
 for(const k of ['storage','sync','personal'])vm.runInContext(scripts[k],ctx);
 vm.runInContext(scripts.auth.replace(/import\('.*?firebase-app.js'\)/,'appSdk').replace(/import\('.*?firebase-auth.js'\)/,'fakeAuth').replace(/import\('.*?firebase-firestore.js'\)/,'mock'),ctx);
 const P=win.Personal;P.init();
 await events.get('DOMContentLoaded')();await init;
 const S=win.TsingshanStorage,sync=win.TsingshanSync;
 return {P,S,win,mock,auth,authSdk,ctx,body,events,actions,store,session,alerts,
  flush:()=>sync.flush(),refresh:()=>get('syncBtn').onclick(),read:()=>JSON.parse(S.peekLocal(sync.PERSONAL_KEY)||'{}')};
}
(async()=>{
 const guest=await device(null);
 assert.equal(guest.P.profile(),null);assert.equal(guest.P.folders().length,0);
 assert.equal(guest.P.record(terms[0].id,{correct:true}),false);
 assert.equal(guest.P.save(terms[0],'flash'),false);
 find(guest.body,'Masuk dengan Google').click();assert(guest.authSdk.popup);
 const a=await device('alice',guest.store,guest.session,false);
 assert.equal(a.P.profile().total,0);
 a.ctx.navigator.onLine=true;await a.events.get('online')();
 assert.equal(a.P.profile().total,1);assert.equal(a.session.size,0);
 assert.equal(a.P.save(terms[0],'flash'),false);assert(a.P.save(terms[0],'favorite'));
 assert.equal(a.P.profile().total,1);assert.equal(a.P.profile().lang,'id');
 a.P.preferences({lang:'zh',theme:'dark',dir:'id-zh',secret:'not-stored'});
 assert.equal(a.read().profile.secret,undefined);
 console.log('PASS guest gate, offline Google return, exact pending action and duplicate prevention');
 const host=element('main');a.P.render('notes',host);
 find(host,'+ Folder').click();find(a.body,'Nama folder').children[0].value='Latihan HSK 5';find(a.body,'Simpan folder').click();
 assert.equal(a.P.profile().folders,1);
 find(host,'+ Catatan').click();find(a.body,'Hanzi atau judul catatan').children[0].value='掌握';
 find(a.body,'Arti Indonesia').children[0].value='menguasai';
 find(a.body,'Catatan pribadi').children[0].value='<img onerror="fail">';
 find(a.body,'Simpan catatan').click();
 assert.equal(a.P.profile().total,2);assert(has(host,'<img onerror="fail">'));
 const own=a.P.folders().at(-1).words[0];assert.equal(own.hanzi,'掌握');
 find(host,'Pilih semua').click();find(host,'Salin').click();find(a.body,'Terapkan').click();
 assert.equal(a.P.folders()[0].words.length,1);
 find(host,'Hapus folder').click();find(a.body,'Hapus').click();
 assert.equal(a.P.profile().folders,0);assert.equal(a.P.profile().total,2);
 assert.equal(a.P.folders()[0].words[0].id,own.id);
 find(host,'Buat permainan').click();assert.equal(a.actions.at(-1).words.length,2);
 console.log('PASS custom folder, manual vocabulary, safe note text, copy, deletion without loss and game launch');
 const id=terms[0].id;
 assert(a.P.record(id,{mode:'flash',rating:0,duration:6}));
 const first=a.P.stats(id);
 assert.equal(first.wrong,1);assert.equal(first.due-first.last,60000);
 a.P.record(id,{mode:'flash',rating:3,duration:20});
 assert.equal(a.P.statsMap()(id).interval,1);assert.equal(a.P.profile().mastered,1);
 a.S.setLocal(a.S.TRACKED_KEYS[1],JSON.stringify({mastery:{'hsk5-0003':true}}));
 const exam={questions:[1],answers:{1:0},total:1,correct:1,finishedAt:new Date(now).toISOString(),durationSeconds:55};
 a.S.setLocal(a.S.TRACKED_KEYS[0],JSON.stringify({H41003:{results:{reading:exam}}}));
 assert.equal(Object.keys(a.read()).filter(k=>k.startsWith('x:')).length,1);
 await a.flush();
 const b=await device('alice');assert.equal(b.P.profile().lang,'zh');assert.equal(b.P.profile().dir,'id-zh');
 assert.equal(b.P.profile().total,2);assert.equal(b.P.stats(id).wrong,1);assert.equal(b.P.stats('hsk5-0003').mastery,3);
 a.P.save(terms[1],'flash');b.P.save(terms[2],'favorite');
 a.P.record(terms[1].id,{mode:'game',correct:true});b.P.record(terms[2].id,{mode:'game',correct:false});
 await a.flush();await b.flush();await a.refresh();
 assert.equal(a.P.profile().total,4);assert.equal(b.P.profile().total,4);
 a.P.render('progress',host);assert(has(host,'50% · 1/2'));assert(has(host,'H41003 · Membaca'));
 find(host,'Mulai review').click();assert.equal(a.actions.at(-1).mode,'flash');
 host.replaceChildren(element('outside'));a.P.refresh();assert.equal(host.children[0].tag,'outside');
 console.log('PASS two devices, existing mastery, independent counters, spaced repetition, review and exam history');
 const c=await device('bob',a.store);
 assert.equal(c.P.profile().total,0);assert.equal(c.P.stats(id).wrong,0);
 assert.equal(c.P.save(terms[0],'favorite'),true);await c.flush();
 const bobKey='learners/bob/progress/vocab',aliceKey='learners/alice/progress/vocab';
 const bobSnapshot=database.get(bobKey);
 a.auth.currentUser={uid:'bob'};assert.equal(a.P.isLoggedIn(),false);assert.equal(a.P.folders().length,0);assert.equal(a.P.profile(),null);
 assert.equal(a.P.record(id,{mode:'game',correct:true}),false);assert.equal((await a.win.TsingshanAuth.deleteAccount()).ok,false);
 a.auth.currentUser={uid:'alice'};a.authSdk.wrong=true;
 assert.equal((await a.win.TsingshanAuth.deleteAccount()).reason,'auth');assert(database.has(aliceKey));
 a.authSdk.wrong=false;
 assert.equal((await a.win.TsingshanAuth.deleteAccount()).ok,true);assert(!database.has(aliceKey));
 assert.equal(a.S.peekLocal('learning_personal_v1'),null);assert.equal(a.S.peekLocal('progress_v1_vocab'),null);
 assert.deepEqual(bobSnapshot,database.get(bobKey));assert.equal(c.P.profile().total,1);
 c.authSdk.fail=true;
 assert.equal((await c.win.TsingshanAuth.deleteAccount()).reason,'partial');assert(!database.has(bobKey));
 console.log('PASS account isolation, mismatched reauthentication blocked and partial account deletion reported');
})().catch(err=>{console.error(err);process.exitCode=1});
