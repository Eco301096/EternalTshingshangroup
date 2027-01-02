const {initializeTestEnvironment,assertSucceeds:ok,assertFails:deny}=require('@firebase/rules-unit-testing');
const {doc,getDoc,deleteDoc,collection,getDocs,setDoc,serverTimestamp,setLogLevel}=require('firebase/firestore');
const fs=require('node:fs'),path=require('node:path');
setLogLevel('silent');
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-tsingshan-uji',firestore:{host:'127.0.0.1',port:8089,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}});
 try{
  const user=(uid,provider='google.com')=>env.authenticatedContext(uid,{firebase:{sign_in_provider:provider}}).firestore();
  const uid='tes-'+crypto.randomUUID(),a=user(uid),b=user('b-'+uid),other=user(uid,'password'),guest=env.unauthenticatedContext().firestore();
  const part='learners/'+uid+'/progress/',ref=db=>doc(db,part+'vocab');
  const changes={items:'{}',version:1,saved:serverTimestamp()};
  await ok(setDoc(ref(a),changes));await ok(getDoc(ref(a)));await ok(setDoc(ref(a),changes));
  for(const db of [b,other,guest]){
   await deny(getDoc(ref(db)));await deny(setDoc(ref(db),changes));await deny(deleteDoc(ref(db)));
  }
  for(const k of ['admin','roles/'+uid,'dictionary/abc','submissions/one']){
   const d=doc(a,k==='admin'?part+k:k);
   await deny(setDoc(d,changes));await deny(getDoc(d));
  }
  for(const bad of [{admin:true},{version:2},{saved:new Date(0)},{items:[]},{items:'x'.repeat(850001)}])await deny(setDoc(ref(a),{...changes,...bad}));
  await deny(getDocs(collection(a,'learners/'+uid+'/progress')));
  await ok(deleteDoc(ref(a)));
  console.log('27 pemeriksaan hak akses lulus di emulator.');
 }finally{await env.cleanup()}
})().catch(e=>{console.error(e.message.slice(0,160));process.exitCode=1});
