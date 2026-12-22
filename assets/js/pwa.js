(function(){
'use strict';
let installPrompt=null;
let swRegistration=null;
const $=(s,r=document)=>r.querySelector(s);

function isStandalone(){
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true;
}
function isIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)}
function fmtBytes(bytes){
  if(!Number.isFinite(bytes)) return '—';
  const units=['B','KB','MB','GB'];let i=0,n=bytes;
  while(n>=1024&&i<units.length-1){n/=1024;i++}
  return `${n>=10||i===0?Math.round(n):n.toFixed(1)} ${units[i]}`;
}
function setText(id,text){const el=$(id);if(el)el.textContent=text}
function toast(msg){const el=$('#toast');if(!el)return;el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800)}
function openInstallHelp(){
  const modal=$('#installHelp');if(!modal)return;
  const copy=$('#installHelpCopy');
  if(copy){
    copy.innerHTML=isIOS()
      ? '<strong>iPhone/iPad:</strong> buka website ini di Safari, ketuk tombol <b>Bagikan</b>, lalu pilih <b>Tambahkan ke Layar Utama</b>.'
      : '<strong>Android:</strong> buka menu browser (⋮), lalu pilih <b>Install app</b> atau <b>Tambahkan ke layar utama</b>. Pada Chrome, tombol Install juga akan muncul otomatis saat tersedia.';
  }
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');
}
function closeInstallHelp(){const modal=$('#installHelp');if(modal){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}}
async function install(){
  if(isStandalone()){toast('Aplikasi sudah terpasang di perangkat ini.');return}
  if(installPrompt){
    installPrompt.prompt();
    const choice=await installPrompt.userChoice.catch(()=>null);
    if(choice?.outcome==='accepted') installPrompt=null;
    updateInstallUI();return;
  }
  openInstallHelp();
}
function updateInstallUI(){
  const installed=isStandalone();
  const btn=$('#installAppBtn');
  if(btn){btn.classList.toggle('hidden',installed);btn.textContent=installed?'✓ Terpasang':'⬇ Install App'}
  setText('#pwaInstallStatus',installed?'Terpasang sebagai aplikasi di perangkat':'Dapat di-install dari browser setelah website dibuka melalui HTTPS/GitHub Pages');
}
async function updateStorageUI(){
  const storage=window.TsingshanStorage;
  if(!storage) return;
  await storage.ready.catch(()=>{});
  const persisted=await storage.persistenceStatus();
  const estimate=await storage.estimate();
  setText('#storageProtectionStatus',persisted?'Persistent storage aktif · data lebih terlindungi':'Data tersimpan lokal + backup IndexedDB');
  if(estimate) setText('#storageUsage',`${fmtBytes(estimate.usage||0)} digunakan dari estimasi ${fmtBytes(estimate.quota||0)}`);
  const btn=$('#protectStorageBtn');if(btn){btn.disabled=persisted;btn.textContent=persisted?'✓ Storage Dilindungi':'Lindungi Data di HP'}
}
async function protectStorage(){
  const ok=await window.TsingshanStorage?.requestPersistence();
  await updateStorageUI();
  toast(ok?'Persistent storage berhasil diaktifkan.':'Browser tetap menyimpan data lokal, tetapi tidak memberikan persistent storage khusus.');
}
function collectAssetPaths(value,out=new Set()){
  if(typeof value==='string'){
    if(/^(assets|audio|data)\//.test(value)) out.add(value);
  }else if(Array.isArray(value)) value.forEach(v=>collectAssetPaths(v,out));
  else if(value&&typeof value==='object') Object.values(value).forEach(v=>collectAssetPaths(v,out));
  return out;
}
async function cacheSelectedPackage(){
  if(!navigator.serviceWorker){toast('Service Worker tidak didukung browser ini.');return}
  const code=$('#packageSelect')?.value; if(!code) return;
  const btn=$('#cachePackageBtn'); if(btn){btn.disabled=true;btn.textContent='Mengunduh...'}
  setText('#offlinePackageStatus',`Menyiapkan paket ${code} untuk offline...`);
  try{
    const meta=window.TSINGSHAN_EXAM_CATALOG?.packages?.find(p=>p.code===code);
    const pkg=await window.TsingshanApp?.ensurePackage(code);
    if(!meta||!pkg) throw new Error('Paket tidak ditemukan.');
    const urls=new Set([meta.dataFile,meta.audioPath,meta.pdfPath,meta.answerPath].filter(Boolean));
    collectAssetPaths(pkg,urls);
    const reg=swRegistration||await navigator.serviceWorker.ready;
    const target=navigator.serviceWorker.controller||reg.active;
    if(!target) throw new Error('Service Worker belum aktif. Muat ulang halaman lalu coba lagi.');
    const channel=new MessageChannel();
    const result=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Waktu unduh paket habis.')),120000);
      channel.port1.onmessage=e=>{clearTimeout(timer);e.data?.ok?resolve(e.data):reject(new Error(e.data?.error||'Gagal mengunduh paket.'))};
      target.postMessage({type:'CACHE_PACKAGE',code,urls:[...urls]},[channel.port2]);
    });
    setText('#offlinePackageStatus',`${code} siap offline · ${result.cached||urls.size} berkas tersimpan`);
    toast(`Paket ${code} siap digunakan offline.`);
  }catch(err){console.error(err);setText('#offlinePackageStatus',`Gagal menyiapkan paket offline: ${err.message}`);toast('Unduh offline gagal. Pastikan koneksi internet stabil.');}
  finally{if(btn){btn.disabled=false;btn.textContent='Unduh Paket Terpilih untuk Offline'}}
}
async function clearOfflinePackages(){
  if(!navigator.serviceWorker) return;
  if(!confirm('Hapus cache paket ujian offline? Progres dan revisi TIDAK akan dihapus.')) return;
  try{
    const reg=swRegistration||await navigator.serviceWorker.ready,target=navigator.serviceWorker.controller||reg.active;
    const channel=new MessageChannel();
    await new Promise((resolve,reject)=>{channel.port1.onmessage=e=>e.data?.ok?resolve():reject(new Error(e.data?.error||'Gagal'));target.postMessage({type:'CLEAR_OFFLINE_PACKAGES'},[channel.port2])});
    setText('#offlinePackageStatus','Belum ada paket ujian yang diunduh khusus untuk offline.');toast('Cache paket offline dihapus. Progres tetap aman.');
  }catch(err){console.error(err);toast('Cache offline tidak dapat dihapus.');}
}
async function registerSW(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol)) return;
  try{
    swRegistration=await navigator.serviceWorker.register('./service-worker.js',{scope:'./',updateViaCache:'none'});
    setText('#serviceWorkerStatus','Offline engine aktif');
  }catch(err){console.warn('Service worker gagal:',err);setText('#serviceWorkerStatus','Offline engine belum aktif')}
}
function bind(){
  $('#installAppBtn')?.addEventListener('click',install);
  $('#installPwaCardBtn')?.addEventListener('click',install);
  $('#installHelpClose')?.addEventListener('click',closeInstallHelp);
  $('#installHelp')?.addEventListener('click',e=>{if(e.target.id==='installHelp')closeInstallHelp()});
  $('#protectStorageBtn')?.addEventListener('click',protectStorage);
  $('#cachePackageBtn')?.addEventListener('click',cacheSelectedPackage);
  $('#clearOfflineBtn')?.addEventListener('click',clearOfflinePackages);
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstallUI()});
window.addEventListener('appinstalled',()=>{installPrompt=null;updateInstallUI();toast('Tsingshan Mandarin berhasil dipasang.')});
window.addEventListener('online',()=>setText('#networkStatus','Online'));
window.addEventListener('offline',()=>setText('#networkStatus','Offline · mode lokal'));
document.addEventListener('DOMContentLoaded',async()=>{
  bind();updateInstallUI();setText('#networkStatus',navigator.onLine?'Online':'Offline · mode lokal');
  await registerSW();await updateStorageUI();
});
window.TsingshanPWA={install,cacheSelectedPackage,updateStorageUI};
})();
