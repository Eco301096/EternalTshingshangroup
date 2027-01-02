// Integration tests use throwaway Chrome profiles and the local Firebase emulators.
// Only synthetic data. No real accounts, shared clipboard, audio, models, or API calls.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8788', allowed=new Set([base,'http://127.0.0.1:8089','http://127.0.0.1:9099']);
const marker='ujiPribadi'+Date.now();
const unexpected=[],errors=[];
const btn=(root,name)=>root.getByRole('button',{name,exact:true});
const nav=(p,name)=>btn(p.locator('#mdNav'),name).click();
const source=p=>p.locator('.tr-input');
const output=p=>p.locator('.tr-output');
async function open(browser,path='/',reuse=''){
 const context=await browser.newContext({viewport:{width:1366,height:920}});
 context.setDefaultTimeout(12000);
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(!allowed.has(u.origin)||(u.origin===base&&/^\/(?:local-ai|v1)\//.test(u.pathname))){
   unexpected.push(u.origin);return route.abort();
  }
  return route.continue();
 });
 context.on('request',r=>{
  if([r.url(),r.postData()].some(v=>v&&(v.includes(marker)||decodeURIComponentSafe(v).includes(marker))))unexpected.push('draf bocor');
 });
 const p=await context.newPage();
 p.on('pageerror',e=>errors.push(e.message.slice(0,140)));
 p.on('console',m=>{if(m.text().includes(marker))unexpected.push('draf di konsol')});
 await p.addInitScript(({base,reuse})=>{
  if(location.origin!==base)return;
  if(reuse)localStorage.setItem('uji-identitas-v1',reuse);
  window.testSpeech=0;
  Object.defineProperty(window,'speechSynthesis',{value:{
   cancel(){},getVoices(){return [{lang:'en-US',localService:true}]},speak(){window.testSpeech++}
  }});
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.testCopy=s}}});
 },{base,reuse});
 await p.goto(base+path+'#translate');
 await source(p).waitFor();
 assert.equal(await p.evaluate(()=>window.TSINGSHAN_FIREBASE_CONFIG?.projectId),'demo-tsingshan-uji');
 assert.equal(await p.evaluate(()=>window.TSINGSHAN_PREVIEW?.loopback),true);
 return p;
}
function decodeURIComponentSafe(v){try{return decodeURIComponent(v)}catch{return v}}
async function privateDraft(p){
 const absent=await p.evaluate(async marker=>{
  if([location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(v=>v.includes(marker)))return false;
  for(const name of await caches.keys()){
   const cache=await caches.open(name);
   for(const r of await cache.keys())if(r.url.includes(marker)||r.url.includes('/local-ai/')||r.url.includes('/v1/'))return false;
  }
  const backups=await new Promise((resolve,reject)=>{
   const db=indexedDB.open('tsingshan-learning-storage');
   db.onerror=()=>reject(db.error);
   db.onsuccess=()=>{
    const conn=db.result;
    if(!conn.objectStoreNames.contains('snapshots')){conn.close();resolve([]);return}
    const read=conn.transaction('snapshots').objectStore('snapshots').getAll();
    read.onerror=()=>reject(read.error);read.onsuccess=()=>{resolve(read.result);conn.close()};
   };
  });
  return !JSON.stringify(backups).includes(marker);
 },marker);
 assert.ok(absent,'Draf masuk penyimpanan otomatis');
}
async function checkSelection(p){
 const txt=source(p),part='我吃饭让后洗澡。',prefix='🌍 '+marker+' ',suffix=' 你呢？';
 await txt.fill(prefix+part+suffix);
 await txt.evaluate((node,[a,b])=>node.setSelectionRange(a,b),[prefix.length,prefix.length+part.length]);
 await btn(p,'Terjemahkan pilihan').click();
 assert.match(await output(p).innerText(),/Bagian yang dipilih/);
 assert.ok(!(await output(p).innerText()).includes(marker));
 await p.locator('#tr-tab-3').click();
 assert.equal(await p.locator('.tr-original mark.tr-error').innerText(),'让后');
 assert.equal(await p.locator('.tr-original mark.tr-style').count(),1);
 assert.match(await output(p).innerText(),/Saya makan, lalu mandi/);
 assert.equal(await txt.inputValue(),prefix+part+suffix);
 await btn(p,'Terapkan semua').click();
 assert.equal(await txt.inputValue(),prefix+'我吃饭，然后洗澡。'+suffix);
 assert.equal(await p.locator('.tr-fix').count(),0);
 await txt.fill(marker+' <img src=x onerror=alert(1)> 我爱中文。');
 await txt.press('Control+Enter');
 assert.equal(await output(p).locator('img').count(),0);
 await p.locator('.tr-warning').waitFor();
 await privateDraft(p);
 await btn(p,'Kosongkan teks').click();
 assert.equal(await txt.inputValue(),'');
 assert.ok(await btn(p,'Terjemahkan').isDisabled());
}
async function dictionary(p){
 await btn(p,'Kata').click();
 await source(p).fill('植物学家');
 await source(p).press('Control+Enter');
 assert.match(await output(p).innerText(),/ahli botani/i);
 await p.locator('.tr-token').first().click();
 assert.match(await p.locator('dialog.tr').innerText(),/植物学/);
 await p.keyboard.press('Escape');
 await btn(p,'Kalimat').click();
 await btn(p,'高铁').click();
 assert.equal(await p.locator('.tr-id').innerText(),'Kami naik kereta cepat ke Shanghai.');
 await btn(output(p),'Salin').first().click();
 assert.equal(await p.evaluate(()=>window.testCopy),'Kami naik kereta cepat ke Shanghai.');
 await output(p).getByRole('button',{name:/^Dengarkan/}).first().click();
 await p.locator('#toast.show').filter({hasText:'Suara Mandarin belum tersedia'}).waitFor();
 assert.equal(await p.evaluate(()=>window.testSpeech),0);
 await p.locator('.tr-pinyin input').uncheck();
 assert.ok(await p.locator('rt').first().isHidden());
 await btn(p,'繁體').click();
 assert.match(await p.locator('.tr-phrase').innerText(),/高鐵/);
 await btn(p,'简体').click();
 await p.locator('.tr-pinyin input').check();
 assert.ok(await p.locator('.tr-phrase rt').first().isVisible());
 await p.locator('.tr-token').filter({hasText:'高'}).click();
 assert.match(await p.locator('dialog.tr').innerText(),/高速铁路/);
 await btn(p.locator('dialog.tr'),'Favorit').click();
 await btn(p,'Nanti saja').click();
 assert.ok(!await p.evaluate(()=>Personal.isLoggedIn()));
 await btn(p,'Paragraf').click();
 await btn(p,'粉丝').click();
 assert.match(await p.locator('.tr-whole').innerText(),/penggemar.*soun/i);
 await p.locator('#tr-tab-0').press('ArrowRight');
 assert.deepEqual(await p.locator('.tr-tile').filter({hasText:'粉'}).locator('.tr-def').allTextContents(),['penggemar','soun']);
 await p.keyboard.press('ArrowRight');
 assert.match(await output(p).innerText(),/Radikal 女.*goresan/);
 await p.keyboard.press('Home');
 await p.locator('.tr-whole').waitFor();
 for(const width of [1366,980,851,768,390,360,320]){
  await p.setViewportSize({width,height:920});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.body.scrollWidth<=innerWidth),'Halaman terlalu lebar di '+width);
  assert.ok(await p.locator('.tr-tabs').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'Tab meluap di '+width);
 }
 await btn(p,'Tukar bahasa').click();
 await btn(p,'Kereta cepat').click();
 await btn(p,'繁體').click();
 await p.locator('.tr-pinyin input').uncheck();
 assert.match(await p.locator('.tr-phrase').innerText(),/高鐵站在哪裡/);
 await btn(p,'简体').click();
 assert.match(await p.locator('.tr-phrase').innerText(),/高铁站在哪里/);
 await p.setViewportSize({width:1366,height:920});
}
async function offline(p){
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.context().setOffline(true);
 try{
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await p.evaluate(()=>navigator.onLine),false);
  await source(p).waitFor();
  assert.equal(await source(p).inputValue(),'');
  await btn(p,'高铁').click();
  assert.match(await output(p).innerText(),/kereta cepat ke Shanghai/);
 }finally{await p.context().setOffline(false)}
}
async function login(p){
 await p.waitForFunction(()=>!!document.getElementById('googleLoginBtn').onclick);
 await p.locator('.md-login').click();
 assert.match(await p.locator('#googleLoginBtn').innerText(),/simulasi/i);
 await p.locator('#googleLoginBtn').click();
 await p.waitForFunction(()=>window.Personal?.isLoggedIn());
 assert.ok(await p.evaluate(()=>TsingshanSync.flush()),'Sinkronisasi awal emulator gagal');
 return p.evaluate(()=>localStorage.getItem('uji-identitas-v1'));
}
async function account(browser){
 const p=await open(browser);
 const id=await login(p);
 assert.match(id,/^uji-/);
 await nav(p,'Penerjemah');
 assert.equal(await source(p).inputValue(),'');
 await btn(p,'粉丝').click();
 await p.locator('#tr-tab-1').click();
 for(const [meaning,kind] of [['penggemar','Kartu hafalan'],['soun','Favorit']]){
  await p.locator('.tr-tile').filter({hasText:meaning}).click();
  await btn(p.locator('dialog.tr'),kind).click();
  const dialog=p.locator('dialog[open]');
  assert.equal(await dialog.getByLabel('Arti Indonesia').inputValue(),meaning);
  assert.ok(await dialog.getByRole('checkbox',{name:new RegExp(kind)}).isChecked());
  await btn(dialog,'Simpan catatan').click();
  await dialog.waitFor({state:'hidden'});
 }
 await source(p).fill(marker+' 我喜欢学习。');await source(p).press('Control+Enter');
 assert.ok(await p.evaluate(()=>TsingshanSync.flush()),'Penyimpanan dua kartu gagal');
 await privateDraft(p);
 await nav(p,'Catatan');
 assert.match(await p.locator('.pn-list').innerText(),/soun[\s\S]*penggemar/);
 await p.context().setOffline(true);
 await p.waitForFunction(()=>!navigator.onLine);
 await btn(p.locator('.pn-row').filter({hasText:'soun'}),'Ubah').click();
 await p.locator('dialog[open]').getByLabel('Catatan pribadi').fill('Bahan untuk sup');
 await btn(p.locator('dialog[open]'),'Simpan catatan').click();
 await p.locator('dialog[open]').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>TsingshanSync.flush()),false);
 await p.context().setOffline(false);
 await p.waitForFunction(()=>navigator.onLine);
 assert.ok(await p.evaluate(()=>TsingshanSync.flush()),'Sinkronisasi setelah luring gagal');
 const [download]=await Promise.all([p.waitForEvent('download'),btn(p,'Unduh CSV').click()]);
 const data=await require('node:fs/promises').readFile(await download.path(),'utf8');
 assert.match(data,/Kartu hafalan.*粉丝.*penggemar/);
 assert.match(data,/Favorit.*粉丝.*soun.*Bahan untuk sup/);
 assert.ok(!data.includes(marker),'Draf muncul dalam ekspor catatan');
 await p.context().close();
 const second=await open(browser,'/',id);
 await login(second);
 await second.waitForFunction(()=>window.Personal?.profile()?.total===2);
 await nav(second,'Catatan');
 assert.match(await second.locator('.pn-list').innerText(),/penggemar/);
 assert.match(await second.locator('.pn-row').filter({hasText:'soun'}).innerText(),/Bahan untuk sup/);
 console.log('OK · edit catatan luring, ekspor CSV, sinkronisasi saat tersambung kembali');
 await second.context().close();
 const other=await open(browser);
 assert.notEqual(await login(other),id);
 await nav(other,'Catatan');
 assert.equal(await other.evaluate(()=>Personal.profile().total),0);
 assert.equal(await other.locator('.pn-list').count(),0);
 await other.context().close();
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
 try{
  const p=await open(browser);
  await checkSelection(p);
  await dictionary(p);
  console.log('OK · pilihan, koreksi, tiga mode, dua arah, audio tanpa Mandarin, tujuh lebar layar');
  await offline(p);
  console.log('OK · muat ulang luring');
  await p.context().close();
  const alias=await open(browser,'/TSINGSHAN_MANDARIN_HSK1_6.html');
  await checkSelection(alias);
  await alias.context().close();
  console.log('OK · pilihan dan koreksi pada kedua pintu masuk');
  await account(browser);
  assert.deepEqual(errors,[]);
  assert.deepEqual(unexpected,[]);
  console.log('OK · dua akun simulasi, dua sesi peramban terpisah, makna terpisah, draf privat, tanpa tujuan eksternal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

