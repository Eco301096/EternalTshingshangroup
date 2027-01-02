// Start the isolated demo only. No install, deploy, credential prompts or downloads.
'use strict';
const fs=require('node:fs'),p=require('node:path'),os=require('node:os');
const {spawn,spawnSync}=require('node:child_process'),net=require('node:net');
const root=p.resolve(__dirname,'..'),extra=p.resolve(root,'../audit-5001/f1');
const exists=fs.existsSync;
const modules=exists(p.join(__dirname,'node_modules/.bin/firebase'))?p.join(__dirname,'node_modules'):p.join(extra,'node_modules');
const emulators=process.env.FIREBASE_EMULATORS_PATH||[p.join(extra,'emulators'),p.join(os.homedir(),'.cache/firebase/emulators')].find(d=>exists(p.join(d,'cloud-firestore-emulator-v1.19.8.jar')));
const java=process.env.JAVA_HOME||'/Applications/Android Studio.app/Contents/jbr/Contents/Home';
const py=process.env.UJI_PYTHON||p.join(extra,'env/bin/python');
const model=process.env.UJI_MODEL||p.join(extra,'qwen-local');
const base='http://127.0.0.1:8788';
const env={...process.env,CI:'true',FIREBASE_CLI_DISABLE_UPDATE_CHECK:'true',NODE_PATH:[modules,process.env.NODE_PATH].filter(Boolean).join(p.delimiter)};
if(emulators)env.FIREBASE_EMULATORS_PATH=emulators;
if(exists(p.join(java,'bin/java'))){env.JAVA_HOME=java;env.PATH=p.join(java,'bin')+p.delimiter+env.PATH}
const children=[];
const sleep=n=>new Promise(resolve=>setTimeout(resolve,n));
function active(port){
 return new Promise(resolve=>{
  const s=net.connect(port,'127.0.0.1');
  const done=result=>{s.destroy();resolve(result)};
  s.setTimeout(900);s.once('timeout',()=>done(false));s.once('error',()=>done(false));s.once('connect',()=>done(true));
 });
}
function launch(bin,args,cwd=root){
 const proc=spawn(bin,args,{cwd,env,stdio:'inherit'});
 proc.on('error',()=>console.warn('Layanan uji tidak dapat dimulai. Periksa panduan lokal.'));
 children.push(proc);
}
async function start(){
 if(!await active(8788))launch(process.execPath,['preview/server.cjs']);
 if(!await active(8787)&&exists(p.join(root,'worker/node_modules/jose'))){
  const cwd=p.join(root,'worker');
  if(spawnSync(process.execPath,['build-index.mjs'],{cwd,env,stdio:'inherit'}).status===0)launch(process.execPath,['tests/local.mjs'],cwd);
 }
 const firebase=p.join(modules,'.bin/firebase');
 if(!await active(8089)&&!await active(9099)){
  if(exists(firebase)&&emulators&&exists(p.join(emulators,'cloud-firestore-emulator-v1.19.8.jar'))){
   launch(firebase,['emulators:start','--config','firebase.uji.json','--project','demo-tsingshan-uji','--only','firestore,auth']);
  }else console.warn('Simulator akun tidak terpasang. Gunakan profil tamu.');
 }
 if(!await active(8791)){
  if(exists(py)&&exists(p.join(model,'model.safetensors')))launch(py,['preview/model.py',model]);
  else console.warn('Model opsional belum terpasang. Kamus tetap tersedia.');
 }
 for(let n=0;n<80&&!await active(8788);n++)await sleep(200);
 const cfg=await fetch(base+'/config/uji.js',{redirect:'error',signal:AbortSignal.timeout(3000)});
 if(!cfg.ok||!(await cfg.text()).includes('demo-tsingshan-uji'))throw Error('Alamat lokal sedang dipakai aplikasi lain.');
 console.log('Pratinjau uji siap di '+base+'/#translate');
 if(children.length)console.log('Biarkan jendela ini terbuka. Tekan Control+C untuk mengakhiri layanan yang dimulai di sini.');
 if(process.argv.includes('--open')&&process.platform==='darwin')spawn('open',[base+'/#translate']);
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{for(const proc of children)if(proc.exitCode===null)proc.kill('SIGTERM')});
start().catch(e=>{console.error('Gagal memulai pratinjau.',e.message);process.exitCode=1});

