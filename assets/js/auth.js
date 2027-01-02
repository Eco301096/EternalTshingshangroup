(function(){
'use strict';
const config=window.TSINGSHAN_FIREBASE_CONFIG||{};
const S=window.TsingshanStorage;
const el=id=>document.getElementById(id);
const login=()=>el('googleLoginBtn'),logout=()=>el('googleLogoutBtn');
const t=(id,zh)=>window.MD?.t?.(id,zh)||id;
const showStatus=text=>{if(el('authStatus'))el('authStatus').textContent=text};
const readyConfig=['apiKey','authDomain','projectId','appId'].every(key=>typeof config[key]==='string'&&config[key].trim());
let active=null,deleting=false;
function current(){
  const u=active?.auth.currentUser;
  return !deleting&&u?.uid&&S.scope==='user_'+u.uid&&active.uid===u.uid?u:null;
}
// Only the Auth emulator accepts this fictitious local identity. Never use OAuth here.
function localCredential(sdk){
 if(location.origin!=='http://127.0.0.1:8788'||!window.TSINGSHAN_PREVIEW?.loopback||config.projectId!=='demo-tsingshan-uji')throw Error('Di luar simulasi');
 const key='uji-identitas-v1';
 let sub=localStorage.getItem(key);
 if(!/^uji-[a-f0-9-]{36}$/.test(sub||'')){
  sub='uji-'+crypto.randomUUID();localStorage.setItem(key,sub);
 }
 return sdk.GoogleAuthProvider.credential(JSON.stringify({sub,email:sub+'@example.test',email_verified:true,name:'Peserta Uji'}));
}
function signIn(){
  if(!login()?.onclick||login().disabled){window.MD?.go('account');return false}
  login().click();
  return true;
}
async function deleteAccount(){
 const user=current();
 if(!user||!active.sdk||navigator.onLine===false)return {ok:false,reason:'offline'};
 const {auth,sdk,app,provider,authSdk}=active;
 const uid=user.uid;
 let removed=false,stopped=false;
 try{
   // Always require reauthentication. A wrong account must fail before writes.
   const result=window.TSINGSHAN_PREVIEW?.loopback?
    await authSdk.reauthenticateWithCredential(user,localCredential(authSdk)):
    await authSdk.reauthenticateWithPopup(user,provider);
   if(result.user.uid!==uid||current()?.uid!==uid)return {ok:false,reason:'auth'};
   deleting=true;
   await window.TsingshanSync.flush();
   if(auth.currentUser?.uid!==uid)throw Error('identity');
   window.TsingshanSync.stop();stopped=true;
   const db=sdk.getFirestore(app),batch=sdk.writeBatch(db);
   for(const part of ['vocab','grammar','radical','exam']){
    batch.delete(sdk.doc(db,'learners',uid,'progress',part));
   }
   await batch.commit();
   removed=true;
   // Apply deletion only to this verified user. Keep other accounts and the
   // guest profile unchanged. Remove both snapshots and edit timestamps.
   const keys=[...S.TRACKED_KEYS,'personal_device',window.TsingshanSync.PERSONAL_KEY,...['exam','vocab','grammar','radical'].map(k=>'progress_v1_'+k)];
   for(const key of keys)await S.removeItem(key);
   localStorage.removeItem('md:history:'+S.scope);
   if(auth.currentUser?.uid!==uid)throw Error('identity');
   await authSdk.deleteUser(user);
   try{sessionStorage.removeItem('tsingshan_continue_v1')}catch{}
   S.switchScope(null);
   active=null;
   location.reload();
   return {ok:true};
 }catch(e){
   deleting=false;
   if(stopped&&!removed&&current()?.uid===uid){
    window.TsingshanSync.start(app,auth,sdk,user).catch(()=>window.Personal?.syncStatus('error'));
   }
   return {ok:false,reason:removed?'partial':e?.code?.startsWith('auth/')?'auth':'network'};
 }
}
window.TsingshanAuth={current,signIn,deleteAccount};
async function init(){
  const preview=window.TSINGSHAN_PREVIEW;
  if(preview){
    showStatus(t('Profil uji terpisah. Pakai identitas fiktif saja.','请仅使用模拟账号。'));
    login().textContent=t('Masuk akun simulasi','模拟登录');
  }
  if(!readyConfig){
    showStatus(t('Login Google belum diaktifkan. Belajar sebagai tamu tetap tersedia.','Google 登录尚未开启，可以继续以访客身份学习。'));
    return;
  }
  if(location.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(location.hostname)){
    showStatus(t('Login Google memerlukan HTTPS. Belajar sebagai tamu tetap tersedia.','Google 登录需要 HTTPS，可以继续以访客身份学习。'));
    return;
  }
  showStatus(preview?t('Menyiapkan simulasi lokal…','本机模拟登录准备中…'):t('Menyiapkan login Google…','正在准备 Google 登录…'));
  try{
    const local=preview?.loopback?await import('/uji-sdk.mjs'):null;
    const [firebase,authSdk]=local?[local,local]:await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')
    ]);
    const app=firebase.getApps().length?firebase.getApp():firebase.initializeApp(config);
    const auth=local?local.initializeAuth(app,{persistence:local.browserLocalPersistence}):authSdk.getAuth(app),provider=new authSdk.GoogleAuthProvider();
    if(local){
      if(config.projectId!=='demo-tsingshan-uji')throw Error('Profil tidak sesuai');
      authSdk.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
      local.connectFirestoreEmulator(local.getFirestore(app),'127.0.0.1',8089);
    }
    provider.setCustomParameters({prompt:'select_account'});
    login().onclick=async()=>{
      login().disabled=true;
      try{
        if(local)await local.signInWithCredential(auth,localCredential(local));
        else await authSdk.signInWithPopup(auth,provider);
      }
      catch(err){
        const msg=local?t('Akun simulasi belum siap. Periksa layanan uji di Mac.','本机模拟登录尚未就绪。'):err?.code==='auth/popup-closed-by-user'?t('Jendela login ditutup.','已关闭登录窗口。'):t('Login gagal. Periksa koneksi dan izinkan jendela masuk Google.','登录失败。请检查网络并允许 Google 登录窗口。');
        showStatus(msg);
        window.MD?.toast(msg);
        window.Personal?.cancelLogin?.();
        login().disabled=false;
      }
    };
    let revision=0;
    logout().onclick=async()=>{
      logout().disabled=true;
      const uid=auth.currentUser?.uid;
      try{
        let timeout;
        showStatus(t('Menyimpan progres sebelum keluar…','正在保存进度，随后退出…'));
        try{
          await Promise.race([
            window.TsingshanSync?.flush(),
            new Promise(resolve=>{timeout=setTimeout(resolve,6000)})
          ]);
        }finally{clearTimeout(timeout)}
        if(auth.currentUser?.uid!==uid)return;
        window.Personal?.cancelLogin?.();
        await authSdk.signOut(auth);
      }
      catch{showStatus(t('Tidak dapat keluar. Silakan coba lagi.','退出失败，请重试。'));logout().disabled=false}
    };
    authSdk.onAuthStateChanged(auth,async user=>{
      if(deleting)return;
      const ticket=++revision;
      active=null;
      window.TsingshanSync?.stop();
      el('authUser').textContent='';
      try{
        await S.ready;
        if(ticket!==revision||auth.currentUser?.uid!==user?.uid)return;
        if(S.switchScope(user?.uid||null)){location.reload();return}
        login().disabled=false;
        login().classList.toggle('hidden',Boolean(user));
        logout().classList.toggle('hidden',!user);
        logout().disabled=false;
        el('authUser').textContent=user?(user.displayName||user.email||t('Akun Google','Google 账号')):'';
        showStatus(user?t('Anda sudah masuk.','已登录。'):t('Anda menggunakan profil tamu.','您正在使用访客模式。'));
        if(user){
          await S.syncKey(window.TsingshanSync.PERSONAL_KEY);
          if(ticket!==revision||auth.currentUser?.uid!==user.uid)return;
          active={uid:user.uid,auth,app,authSdk,provider};
        }
        window.Personal?.authChanged?.();
        if(user){
          try{
            const sdk=local||await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
            if(ticket!==revision||current()?.uid!==user.uid)return;
            active.sdk=sdk;
            await window.TsingshanSync.start(app,auth,sdk,user);
          }catch{if(ticket===revision){window.Personal?.syncStatus('error');showStatus(t('Anda sudah masuk. Sinkronisasi belum tersedia. Muat ulang saat terhubung internet.','已登录。同步暂不可用，请联网后刷新。'))}}
        }
      }catch{showStatus(t('Periksa ruang dan izin penyimpanan peramban.','请检查浏览器存储空间和权限。'))}
    },()=>showStatus(t('Status login tidak dapat diperiksa. Sambungkan kembali ke internet.','无法检查登录状态。请重新联网。')));
  }catch{
    showStatus(t('Layanan login belum dapat dimuat. Periksa koneksi internet.','登录服务未加载，请检查网络。'));
  }
}
document.addEventListener('DOMContentLoaded',init);
})();
