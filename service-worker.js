'use strict';
const VERSION='v28-mandarin-offline-pdf';
const SHELL_CACHE=`tsingshan-shell-${VERSION}`;
const RUNTIME_CACHE=`tsingshan-runtime-${VERSION}`;
const PACKAGE_CACHE=`tsingshan-packages-${VERSION}`;
const SHELL=[
  './','./index.html','./manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/storage.js','./assets/js/sync.js','./config/firebase-config.js','./assets/js/auth.js','./assets/js/teacher.js','./assets/js/exam.js','./assets/js/pwa.js','./assets/js/vocab.js','./assets/js/grammar.js','./assets/js/radical.js',
  './data/exam-catalog.js','./data/vocabulary-data.js','./data/vocabulary-usage.js','./data/vocabulary-usage-hsk1.js','./data/vocabulary-usage-hsk2-reviewed.js','./data/vocabulary-usage-hsk3-reviewed.js','./data/vocabulary-usage-hsk3-batch2.js','./data/vocabulary-usage-hsk4-batch1.js','./data/vocabulary-usage-hsk5-batch1.js','./data/vocabulary-usage-hsk6-batch1.js','./data/vocabulary-usage-hsk3-batch3.js','./data/vocabulary-usage-hsk4-batch2.js','./data/vocabulary-usage-hsk6-batch2.js','./data/vocabulary-usage-hsk5-batch2.js','./data/vocabulary-usage-hsk3-batch4.js','./data/vocabulary-usage-hsk4-batch3.js','./data/vocabulary-usage-hsk6-batch3.js','./data/vocabulary-usage-hsk5-batch3.js','./data/vocabulary-usage-hsk3-batch5.js','./data/vocabulary-usage-hsk4-batch4.js','./data/vocabulary-usage-hsk5-batch4.js','./data/vocabulary-usage-complete.js','./data/grammar-data.js','./data/grammar-pdf-points.js','./data/grammar-audit.js','./data/radical-data.js','./data/kosakata_hsk1_6_lengkap_v9.csv',
  './assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/icons/apple-touch-icon.png',
  './assets/tsingshang-logo.png'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  const keep=new Set([SHELL_CACHE,RUNTIME_CACHE,PACKAGE_CACHE]);
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tsingshan-')&&!keep.has(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

async function networkFirst(request,fallback){
  try{
    const response=await fetch(request);
    if(response&&response.ok){const cache=await caches.open(RUNTIME_CACHE);cache.put(request,response.clone()).catch(()=>{})}
    return response;
  }catch(err){return (await caches.match(request))||(fallback?await caches.match(fallback):undefined)||Response.error()}
}
async function cacheFirst(request){
  const cached=await caches.match(request);if(cached)return cached;
  const response=await fetch(request);
  if(response&&response.ok){const cache=await caches.open(RUNTIME_CACHE);cache.put(request,response.clone()).catch(()=>{})}
  return response;
}
async function rangeResponse(request){
  const range=request.headers.get('range');
  const baseRequest=new Request(request.url,{method:'GET',headers:{'Accept':'audio/mpeg,*/*'}});
  let cached=await caches.match(baseRequest,{ignoreVary:true});
  if(!cached){
    try{
      const full=await fetch(baseRequest);
      if(!full.ok)return fetch(request);
      const cache=await caches.open(PACKAGE_CACHE);await cache.put(baseRequest,full.clone());cached=full;
    }catch{return Response.error()}
  }
  if(!range)return cached;
  const buffer=await cached.arrayBuffer();
  const match=/bytes=(\d*)-(\d*)/.exec(range);
  if(!match)return cached;
  let start=match[1]?Number(match[1]):0;
  let end=match[2]?Number(match[2]):buffer.byteLength-1;
  if(!match[1]&&match[2]){const suffix=Number(match[2]);start=Math.max(0,buffer.byteLength-suffix);end=buffer.byteLength-1}
  start=Math.max(0,start);end=Math.min(buffer.byteLength-1,end);
  if(start>end||start>=buffer.byteLength)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${buffer.byteLength}`}});
  const chunk=buffer.slice(start,end+1);
  return new Response(chunk,{status:206,headers:{
    'Content-Type':cached.headers.get('Content-Type')||'audio/mpeg',
    'Content-Length':String(chunk.byteLength),
    'Content-Range':`bytes ${start}-${end}/${buffer.byteLength}`,
    'Accept-Ranges':'bytes'
  }});
}

self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url);if(url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(networkFirst(request,'./index.html'));return;
  }
  if(/\.mp3$/i.test(url.pathname)){
    event.respondWith(request.headers.has('range')?rangeResponse(request):networkFirst(request));return;
  }
  if(/\.pdf$/i.test(url.pathname)){
    event.respondWith(networkFirst(request));return;
  }
  if(/\.(?:js|css|json|webmanifest|csv)$/i.test(url.pathname)){
    event.respondWith(networkFirst(request));return;
  }
  if(/\.(?:webp|png|jpg|jpeg)$/i.test(url.pathname)){
    event.respondWith(cacheFirst(request));
  }
});

self.addEventListener('message',event=>{
  const data=event.data||{};
  const reply=payload=>{try{event.ports?.[0]?.postMessage(payload)}catch{}};
  if(data.type==='CACHE_PACKAGE'){
    event.waitUntil((async()=>{
      try{
        const urls=Array.isArray(data.urls)?data.urls:[];
        const cache=await caches.open(PACKAGE_CACHE);let cached=0;
        for(const relative of urls){
          try{
            const absolute=new URL(relative,self.registration.scope).href;
            const req=new Request(absolute,{method:'GET'});
            const res=await fetch(req);
            if(res.ok){await cache.put(req,res.clone());cached++}
          }catch(err){console.warn('cache package gagal',relative,err)}
        }
        if(!urls.length||cached!==urls.length)throw Error('Berkas yang tersimpan hanya ' + cached + ' dari ' + urls.length + '. Silakan ulangi unduhan.');
        reply({ok:true,cached,total:urls.length,code:data.code||''});
      }catch(err){reply({ok:false,error:String(err?.message||err)})}
    })());
  }else if(data.type==='CLEAR_OFFLINE_PACKAGES'){
    event.waitUntil(caches.delete(PACKAGE_CACHE).then(()=>reply({ok:true})).catch(err=>reply({ok:false,error:String(err)})));
  }
});
