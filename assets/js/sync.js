(function(){
'use strict';
const S=window.TsingshanStorage;
const names=['exam','vocab','grammar','radical'];
const pairs=S.TRACKED_KEYS.map((key,i)=>({key,name:names[i]}));
const sections=['simulation','target','listening','reading','writing'];
const pkgId=/^H[2-6]\d{4}$/,wordId=/^hsk[1-6]-\d{4}$/,mistakeId=/^(listening|reading|writing):\d+$/;
const safe=id=>!id.split('/').some(part=>['__proto__','constructor','prototype'].includes(part));
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const serialize=JSON.stringify;
const equal=(a,b)=>serialize(a)===serialize(b);
const decode=raw=>JSON.parse(raw||'{}');
const read=key=>decode(S.peekLocal(key));
const ledger=name=>'progress_v1_'+name;
let session=null;

// Only completed results and study progress travel between devices. An exam
// currently being answered and the selected display filters stay on this device.
function split(name,data){
 const values=Object.create(null);
 if(name==='vocab'){
  for(const type of ['mastery','errors'])for(const [id,v] of Object.entries(data[type]||{}))if(wordId.test(id))values[type+'/'+id]=v;
  for(const x of data.history||[])if(Number.isSafeInteger(x.at))values['history/'+x.at]=x;
 }else if(name==='exam'){
  for(const [id,pkg] of Object.entries(data))if(pkgId.test(id)){
   for(const [part,result] of Object.entries(pkg.results||{}))if(sections.includes(part))values[id+'/results/'+part]=result;
   for(const [part,m] of Object.entries(pkg.mistakes||{}))if(mistakeId.test(part))values[id+'/mistakes/'+part]=m;
  }
 }else for(const [id,v] of Object.entries(data))if(safe(id)&&record(v)&&typeof v.mastered==='boolean')values[id]=v;
 return values;
}
function validResult(v){
 if(!record(v)||!Array.isArray(v.questions)||!record(v.answers)||![v.total,v.correct].every(Number.isFinite))return false;
 // Score fields are rendered as numbers in the result cards.
 const numeric=x=>['correct','total','score100','manualTotal','manualAnswered','durationSeconds','allTotal'].every(k=>x[k]==null||Number.isFinite(x[k]));
 return numeric(v)&&(!v.breakdown||(record(v.breakdown)&&Object.values(v.breakdown).every(x=>record(x)&&numeric(x))));
}
function combine(name,local,values){
 const next=name==='vocab'?{...local,mastery:{},errors:{},history:[]}:name==='exam'?{...local}:{};
 if(name==='exam')for(const id of Object.keys(next))if(pkgId.test(id))next[id]={...next[id],results:{},mistakes:{}};
 for(const [path,[time,v]] of Object.entries(values)){
  if(v===null||!Number.isSafeInteger(time)||!safe(path))continue;
  const [a,b,c]=path.split('/');
  if(name==='vocab'){
   if(a==='history'&&record(v)&&Number.isSafeInteger(v.at))next.history.push(v);
   if(!wordId.test(b))continue;
   if(a==='mastery'&&v===true)next.mastery[b]=true;
   if(a==='errors'&&record(v)&&Array.isArray(v.sources)&&Number.isFinite(v.count)&&Number.isFinite(v.streak||0))next.errors[b]=v;
  }else if(name==='exam'){
   if(!pkgId.test(a)||!record(v))continue;
   if(b==='results'&&sections.includes(c)&&validResult(v)){
    const pkg=next[a]??={results:{},mistakes:{}};pkg.results[c]=v;
   }
   if(b==='mistakes'&&mistakeId.test(c)&&Number.isFinite(v.wrongCount||0)&&Number.isFinite(v.number)){
    const pkg=next[a]??={results:{},mistakes:{}};pkg.mistakes[c]=v;
   }
  }else if(record(v)&&typeof v.mastered==='boolean')next[path]=v;
 }
 if(name==='vocab')next.history=next.history.sort((a,b)=>b.at-a.at).slice(0,50);
 return next;
}

// [edit time, value] per item. A null value is an explicit deletion, not a
// missing field. Timestamp ties resolve the same way on both clients.
function applyChanges(baseline,before,after,now){
 const out={...baseline};
 for(const id of new Set([...Object.keys(before),...Object.keys(after)]))if(safe(id)&&!equal(before[id],after[id])){
   out[id]=[Math.max(now,(out[id]?.[0]||0)+1),after[id]??null];
 }
 return out;
}
function merge(a,b){
 if(!record(b))throw Error('Format progres tidak valid');
 const out={...a};
 for(const [id,cell] of Object.entries(b)){
  if(!safe(id)||!Array.isArray(cell)||!Number.isSafeInteger(cell[0])||cell[0]<0||cell.length!==2)throw Error('Format progres tidak valid');
  const prev=out[id];
  if(!prev||prev[0]<cell[0]||(prev[0]===cell[0]&&(cell[1]===null||(prev[1]!==null&&serialize(prev)<serialize(cell)))))out[id]=cell;
 }
 return out;
}

// A screen can save a stale copy after sync. Replay only the user's own edits
// on top of the latest local data, never an old copy of every unchanged item.
function rebase(key,view,requested,current){
 const {name}=pairs.find(p=>p.key===key);
 const input=decode(requested),latest=decode(current);
 const base=applyChanges({}, {},split(name,latest),1);
 const edited=applyChanges(base,split(name,decode(view)),split(name,input),2);
 return serialize(combine(name,input,edited));
}
function cells(name,initial){
 const raw=S.peekLocal(ledger(name));
 // Legacy progress has no edit times. Real edits and deletions take priority.
 return raw===null?applyChanges({}, {},split(name,initial),1):decode(raw);
}
function changed(key,before,after){
 const pair=pairs.find(p=>p.key===key);
 if(!pair||S.scope==='guest')return;
 try{
  const prev=decode(before),next=decode(after);
  const left=split(pair.name,prev),right=split(pair.name,next);
  if(equal(left,right))return;
  // Persist clocks at edit time even before the Firebase SDK loads or when
  // offline, so reconnecting cannot make old changes appear newer.
  const updates=applyChanges(cells(pair.name,prev),left,right,Date.now());
  S.setLocal(ledger(pair.name),serialize(updates));
  session?.mark(pair.name);
 }catch(e){
  console.warn('[progres] Catatan perubahan tidak dapat disimpan.',e.name);
  session?.warn();
 }
}
function stop(){session?.stop();session=null}
function flush(){return session?.run()??Promise.resolve(false)}
function start(app,auth,sdk,user){
 stop();
 if(!user||S.scope!=='user_'+user.uid||auth.currentUser?.uid!==user.uid)return;
 const db=sdk.getFirestore(app),valid=()=>!stopped&&auth.currentUser?.uid===user.uid&&S.scope==='user_'+user.uid;
 const status=document.getElementById('syncStatus'),button=document.getElementById('syncBtn'),box=document.getElementById('syncBox'),reload=document.getElementById('syncReload');
 box.classList.remove('hidden');
 let running=null,stale=false,timer,stopped=false,storageError=false;
 const dirty=new Set(names);
 async function syncPart({name,key}){
   const ref=sdk.doc(db,'learners',user.uid,'progress',name);
   const result=await sdk.runTransaction(db,async tx=>{
    const snapshot=await tx.get(ref);
    if(!valid())throw Error('Profil telah berubah');
    const data=snapshot.exists()?snapshot.data():null;
    if(data&&(data.version!==1||typeof data.items!=='string'))throw Error('Format progres tidak didukung');
    const remote=data?JSON.parse(data.items):{};
    const joined=merge(cells(name,read(key)),remote);
    if(!equal(joined,remote)){
     const items=serialize(joined);
     if(new TextEncoder().encode(items).length>850000)throw Error('Progres terlalu besar');
     tx.set(ref,{items,version:1,saved:sdk.serverTimestamp()});
    }
    return joined;
   });
   if(!valid())return;
   // A local edit can occur while a transaction is committing.
   const local=read(key),joined=merge(result,cells(name,local)),next=combine(name,local,joined);
   if(!equal(split(name,local),split(name,next))){
    S.restoreLocal(key,serialize(next));S.backupKey(key);stale=true;
   }
   S.setLocal(ledger(name),serialize(joined));
 }
 async function drain(){
  if(!valid())return false;
  if(navigator.onLine===false){
   status.textContent='Offline. Perubahan tersimpan di perangkat dan akan dicoba kembali saat terhubung.';
   return false;
  }
  button.disabled=true;status.textContent='Menyinkronkan progres…';
  const failed=new Set();
  try{
   while(valid()&&dirty.size){
    const name=dirty.values().next().value;
    dirty.delete(name);
    try{await syncPart(pairs.find(p=>p.name===name))}
    catch(e){failed.add(name);console.warn('[progres]',e.code||e.message)}
   }
   if(!valid())return false;
   for(const name of failed)dirty.add(name);
   if(stale)reload.classList.remove('hidden');
   if(storageError){warn();return false}
   if(failed.size){
    status.textContent='Sinkronisasi tertunda. Progres tetap tersimpan di perangkat ini. Periksa koneksi, lalu coba lagi.';
    return false;
   }
   status.textContent=stale?'Progres dari perangkat lain sudah tersimpan. Muat ulang untuk melihat perubahan.':'Terakhir disinkronkan pukul '+new Date().toLocaleTimeString('id-ID')+'.';
   return true;
  }finally{if(valid())button.disabled=false}
 }
 function run(){
  clearTimeout(timer);
  if(!running)running=drain().finally(()=>{running=null});
  return running;
 }
 function refresh(){if(valid()){names.forEach(n=>dirty.add(n));return run()}}
 function mark(name){
  if(!valid())return;
  dirty.add(name);
  status.textContent='Perubahan tersimpan di perangkat. Menunggu sinkronisasi…';
  clearTimeout(timer);timer=setTimeout(run,3500);
 }
 function warn(){storageError=true;status.textContent='Catatan sinkronisasi gagal disimpan. Periksa ruang penyimpanan perangkat.'}
 function end(){
  stopped=true;clearTimeout(timer);window.removeEventListener('online',refresh);
  button.onclick=reload.onclick=null;box.classList.add('hidden');
 }
 session={run,mark,stop:end,warn};
 reload.onclick=()=>location.reload();button.onclick=refresh;
 window.addEventListener('online',refresh);
 return run();
}
window.TsingshanSync={start,stop,flush,changed,rebase,merge,split,combine,applyChanges};
})();
