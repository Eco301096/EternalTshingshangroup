// Isolate the preview even if opened from an unrelated host or without emulators.
(() => {
  const loopback=location.origin==='http://127.0.0.1:8788';
  window.TSINGSHAN_PREVIEW=Object.freeze({loopback,external:false,api:loopback?'http://127.0.0.1:8787':''});
  window.TSINGSHAN_FIREBASE_CONFIG=loopback ? {
    projectId:'demo-tsingshan-uji', apiKey:'demo-only',authDomain:'demo-tsingshan-uji.firebaseapp.com',appId:'1:1234567890:web:0000000000000000'
  } : {};
})();
