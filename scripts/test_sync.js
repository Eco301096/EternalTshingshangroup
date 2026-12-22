'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['storage','sync','auth'].map(f=>fs.readFileSync(__dirname+'/../assets/js/'+f+'.js','utf8'));
const database=new Map();
let now=200000, writes=0;
function device(uid,store=new Map()){
 const el=new Map(),events=new Map(),alarms=new Map();
 const get=id=>{
  if(!el.has(id)){
   const classes=new Set();
   el.set(id,{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)}});
  }
  return el.get(id);
 };
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const win={addEventListener:(n,fn)=>events.set(n,fn),removeEventListener:(n,f)=>{if(events.get(n)===f)events.delete(n)}};
 const ctx=vm.createContext({window:win,localStorage,Date:class extends Date{static now(){return ++now}},
  navigator:{onLine:true},console:{warn(){},error:console.error},
  location:{protocol:'https:',reload(){}},TextEncoder,
  document:{getElementById:get,addEventListener:(n,fn)=>events.set(n,fn)},
  setTimeout(fn){const id=Symbol();alarms.set(id,fn);return id},clearTimeout(id){alarms.delete(id)}});
 const user=uid?{uid,email:uid+'@example.test'}:null,auth={currentUser:user};
 if(uid)store.set('tsingshan_profile_scope_v1','user_'+uid);
 else store.set('tsingshan_profile_scope_v1','guest');
 const mock={
  getFirestore:()=>database,doc:(_,a,id,b,name)=>[a,id,b,name].join('/'),
  serverTimestamp:()=>now,
  async runTransaction(_,cb){
   const pending=[];
   const result=await cb({
    async get(ref){
     assert.equal(ref.split('/')[1],uid);
     if(mock.fail===ref.split('/')[3])throw Error('unavailable');
     const data=database.get(ref);
     return {exists:()=>!!data,data:()=>data};
    },
    set(ref,value){assert.equal(value.version,1);assert.equal(typeof value.items,'string');pending.push([ref,value])}
   });
   if(mock.beforeCommit)await mock.beforeCommit();
   for(const [k,v] of pending){database.set(k,v);writes++}
   return result;
  }
 };
 vm.runInContext(files[0],ctx);vm.runInContext(files[1],ctx);
 const S=win.TsingshanStorage,sync=win.TsingshanSync;
 return {win,S,sync,get,events,store,auth,mock,ctx,
  start:async()=>{await S.ready;return sync.start({},auth,mock,user)},
  refresh:()=>get('syncBtn').onclick(),flush:()=>sync.flush(),
  read:i=>JSON.parse(S.getLocal(S.TRACKED_KEYS[i])||'{}'),
  peek:i=>JSON.parse(S.peekLocal(S.TRACKED_KEYS[i])||'{}'),
  save:(i,value)=>S.setLocal(S.TRACKED_KEYS[i],JSON.stringify(value)),
  listen:async signOut=>{
   win.TSINGSHAN_FIREBASE_CONFIG={apiKey:'fake',projectId:'test',appId:'fake',authDomain:'test.invalid'};
   let ready;
   const authSdk={GoogleAuthProvider:class{setCustomParameters(){}},getAuth:()=>auth,onAuthStateChanged:(_,cb)=>{ready=cb(user)},signOut};
   ctx.fakeApp={getApps:()=>[],initializeApp:()=>({})};ctx.fakeAuth=authSdk;ctx.firestore=mock;
   vm.runInContext(files[2].replace(/import\('.*?firebase-app.js'\)/,'fakeApp').replace(/import\('.*?firebase-auth.js'\)/,'fakeAuth').replace(/import\('.*?firebase-firestore.js'\)/,'firestore'),ctx);
   await events.get('DOMContentLoaded')();await ready;
  }
 };
}
(async()=>{
 const a=device('alice'),b=device('alice'),c=device('bob'),guest=device(null);
 const result={questions:[1],answers:{1:0},total:1,correct:1,score100:100};
 const aView={mastery:{'hsk4-0001':true},history:[{at:99,score:75}],errors:{},level:'HSK4'};
 a.save(0,{H41003:{results:{target:result},active:{section:'writing'}}});
 a.save(1,aView);a.save(2,{g01:{mastered:true}});a.save(3,{water:{mastered:true}});
 await a.start();assert.equal(writes,4);
 const beforeView=b.read(1);
 await b.start();
 assert.equal(b.peek(0).H41003.active,undefined);
 assert.deepEqual(b.peek(0).H41003.results.target,result);
 assert.equal(b.peek(1).level,undefined);
 assert.equal(b.peek(2).g01.mastered,true);assert.equal(b.peek(3).water.mastered,true);
 // The vocabulary view was loaded before the cloud data arrived.
 beforeView.mastery={'hsk4-0002':true};beforeView.level='HSK5';
 b.save(1,beforeView);await b.flush();
 await a.refresh();
 assert.deepEqual(a.peek(1).mastery,{'hsk4-0001':true,'hsk4-0002':true});
 assert.equal(a.peek(1).level,'HSK4');
 const fresh=b.read(1);delete fresh.mastery['hsk4-0001'];b.save(1,fresh);await b.flush();
 await a.refresh();
 aView.mastery['hsk4-0003']=true;
 a.save(1,aView);await a.flush();await b.refresh();
 assert.deepEqual(b.peek(1).mastery,{'hsk4-0002':true,'hsk4-0003':true});
 assert.equal(b.peek(1).history.length,1);
 assert.equal(a.peek(0).H41003.active.section,'writing');
 const prev=writes;await a.refresh();await b.refresh();assert.equal(writes,prev);
 console.log('PASS two devices, stale views, completed target results, active exam isolation and stable reads');

 // Deletions persist even if a device closes before the debounce timer fires.
 b.ctx.navigator.onLine=false;
 await b.S.removeItem(b.S.TRACKED_KEYS[2]);
 assert.equal(await b.flush(),false);
 b.sync.stop();
 const restarted=device('alice',b.store);
 await restarted.start();await a.refresh();
 assert.deepEqual(a.peek(2),{});
 const offline=device('alice',a.store);offline.ctx.navigator.onLine=false;
 offline.save(3,{water:{mastered:false}}); // Before the SDK is available.
 restarted.save(3,{water:{mastered:true,updatedAt:'newer'}});await restarted.flush();
 await offline.start();offline.ctx.navigator.onLine=true;
 await offline.events.get('online')();
 assert.equal(offline.peek(3).water.updatedAt,'newer');
 console.log('PASS offline restart, explicit deletion and actual edit time before SDK startup');

 await c.start();assert.deepEqual(c.peek(1),{});
 guest.save(1,aView);await guest.start();assert.equal(guest.events.has('online'),false);
 c.save(2,{g02:{mastered:true}});await c.flush();await restarted.refresh();
 assert.deepEqual(restarted.peek(2),{});
 assert.equal(database.has('learners/bob/progress/grammar'),true);
 assert.equal(database.has('learners/guest/progress/vocab'),false);
 const switched=device('bob',a.store);assert.deepEqual(switched.peek(1),{});
 console.log('PASS separate Google accounts and guest profile');

 const d=device('dan');await d.start();
 let concurrent=false;
 d.mock.beforeCommit=()=>{if(!concurrent){concurrent=true;d.save(2,{g01:{mastered:true},g02:{mastered:true}})}};
 d.save(2,{g01:{mastered:true}});await d.flush();
 const e=device('dan');await e.start();
 assert.deepEqual(e.peek(2),{g01:{mastered:true},g02:{mastered:true}});
 d.mock.fail='grammar';d.save(2,{g02:{mastered:false}});d.save(3,{sun:{mastered:true}});
 assert.equal(await d.flush(),false);
 await e.refresh();assert.equal(e.peek(3).sun.mastered,true);
 d.mock.fail=null;await d.flush();await e.refresh();
 assert.deepEqual(e.peek(2),{g02:{mastered:false}});
 console.log('PASS edit during commit, per-section failure isolation and retry');

 const f=device('fiona');let signedOut=false;
 await f.listen(async auth=>{
  assert(database.has('learners/fiona/progress/radical'),'sign-out happened before upload');
  signedOut=true;auth.currentUser=null;
 });
 f.save(3,{heart:{mastered:true}});await f.get('googleLogoutBtn').onclick();assert(signedOut);
 const g=device('greg');let offlineOut=false;
 await g.listen(async()=>{offlineOut=true});
 g.ctx.navigator.onLine=false;g.save(3,{river:{mastered:true}});
 await g.get('googleLogoutBtn').onclick();assert(offlineOut);
 const next=device('greg',g.store);await next.start();assert(database.has('learners/greg/progress/radical'));
 console.log('PASS sign-out waits for pending writes and still works when offline');
})().catch(err=>{console.error(err);process.exitCode=1});
