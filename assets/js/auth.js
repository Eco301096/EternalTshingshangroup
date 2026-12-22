(function(){
'use strict';

const config=window.TSINGSHAN_FIREBASE_CONFIG||{};
const status=()=>document.getElementById('authStatus');
const userLabel=()=>document.getElementById('authUser');
const login=()=>document.getElementById('googleLoginBtn');
const logout=()=>document.getElementById('googleLogoutBtn');
const showStatus=text=>{if(status())status().textContent=text};
const readyConfig=['apiKey','authDomain','projectId','appId'].every(key=>typeof config[key]==='string'&&config[key].trim());

async function init(){
  if(!readyConfig){
    showStatus('Login Google belum diaktifkan oleh pengelola. Anda tetap dapat belajar sebagai tamu.');
    return;
  }
  if(location.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(location.hostname)){
    showStatus('Login Google memerlukan situs HTTPS atau server lokal. Aplikasi tetap dapat digunakan sebagai tamu.');
    return;
  }
  showStatus('Menyiapkan login Google…');
  try{
    const [firebase,authSdk]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')
    ]);
    const app=firebase.getApps().length?firebase.getApp():firebase.initializeApp(config);
    const auth=authSdk.getAuth(app),provider=new authSdk.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    login().onclick=async()=>{
      login().disabled=true;
      try{await authSdk.signInWithPopup(auth,provider)}
      catch(err){
        console.error('[login]',err);
        showStatus(err?.code==='auth/popup-closed-by-user'?'Jendela login ditutup. Silakan coba lagi.':'Login gagal. Periksa koneksi, izin pop-up, dan konfigurasi login.');
        login().disabled=false;
      }
    };
    let revision=0;
    logout().onclick=async()=>{
      logout().disabled=true;
      const uid=auth.currentUser?.uid;
      try{
        // Let edits in the debounce window finish first. An unavailable network
        // must not prevent a user on a shared device from signing out.
        let timeout;
        showStatus('Menyimpan progres sebelum keluar…');
        try{
          await Promise.race([
            window.TsingshanSync?.flush(),
            new Promise(resolve=>{timeout=setTimeout(resolve,6000)})
          ]);
        }finally{clearTimeout(timeout)}
        if(auth.currentUser?.uid!==uid)return;
        await authSdk.signOut(auth);
      }
      catch(err){console.error('[logout]',err);showStatus('Tidak dapat keluar. Silakan coba lagi.');logout().disabled=false}
    };
    authSdk.onAuthStateChanged(auth,async user=>{
      const ticket=++revision;
      window.TsingshanSync?.stop();
      userLabel().textContent='';
      try{
        await window.TsingshanStorage.ready;
        if(ticket!==revision||auth.currentUser?.uid!==user?.uid)return;
        if(window.TsingshanStorage.switchScope(user?.uid||null)){location.reload();return}
        login().disabled=false;
        login().classList.toggle('hidden',Boolean(user));
        logout().classList.toggle('hidden',!user);
        logout().disabled=false;
        userLabel().textContent=user?(user.displayName||user.email||'Akun Google'):'';
        showStatus(user?'Anda sudah masuk.':'Anda menggunakan profil tamu.');
        if(user){
          try{
            const sdk=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
            if(ticket===revision&&auth.currentUser?.uid===user.uid)await window.TsingshanSync.start(app,auth,sdk,user);
          }catch{if(ticket===revision)showStatus('Anda sudah masuk. Sinkronisasi belum tersedia. Muat ulang saat terhubung internet.')}
        }
      }catch(err){console.error('[profil]',err);showStatus('Profil tidak dapat disimpan di perangkat. Periksa pengaturan penyimpanan browser.')}
    },err=>{console.error('[login]',err);showStatus('Status login tidak dapat diperiksa. Coba kembali saat terhubung internet.')});
  }catch(err){
    console.error('[login]',err);
    showStatus('Layanan login belum dapat dimuat. Periksa koneksi internet dan konfigurasi Firebase.');
  }
}
document.addEventListener('DOMContentLoaded',init);
})();
