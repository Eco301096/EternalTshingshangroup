// Loopback only. Serve the static app, never Worker sources, secrets, logs, or directories.
const {createServer}=require('node:http'),fs=require('node:fs'),p=require('node:path');
const root=p.resolve(__dirname,'..'),base='http://127.0.0.1:8788';
const mimes={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.mp3':'audio/mpeg','.pdf':'application/pdf','.csv':'text/csv','.svg':'image/svg+xml','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
let sdk;
try{
 sdk=require('esbuild').buildSync({stdin:{contents:"export * from 'firebase/app'; export * from 'firebase/auth'; export * from 'firebase/firestore'",resolveDir:__dirname},nodePaths:(process.env.NODE_PATH||'').split(p.delimiter).filter(Boolean),bundle:true,write:false,format:'esm',minify:true}).outputFiles[0].contents;
}catch{console.warn('SDK simulator belum dimuat. Hanya tamu.')}
let busy=false;
async function ai(req,res,path){
 const health=path==='/local-ai/health',review=path==='/local-ai/review';
 if(!health&&((!review&&path!=='/local-ai/translate')||req.method!=='POST'||req.headers.origin!==base||req.headers['content-type']!=='application/json'))return res.writeHead(403).end();
 if(health&&req.method!=='GET')return res.writeHead(405).end();
 const options={signal:AbortSignal.timeout(health?1400:110000)};
 if(!health){
  if(busy)return res.writeHead(429).end();
  let data='';
  req.setEncoding('utf8');
  for await(const chunk of req){data+=chunk;if(data.length>16000)return res.writeHead(413).end()}
  if(review){
   const {text}=JSON.parse(data);
   if(typeof text!=='string'||!text.trim()||[...text].length>160)return res.writeHead(400).end();
   Object.assign(options,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text})});
  }else{
  const {texts,context,direction}=JSON.parse(data);
  if(!['zh-id','id-zh'].includes(direction)||!Array.isArray(texts)||!texts.length||texts.length>12||texts.some(s=>typeof s!=='string'||!s.trim())||typeof context!=='string'||[...texts.join('')+context].length>1500)return res.writeHead(400).end();
  Object.assign(options,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({texts,context,direction})});
  }
  if(busy)return res.writeHead(429).end();
  busy=true;
 }
 try{
  const r=await fetch('http://127.0.0.1:8791'+(health?'/health':review?'/review':'/translate'),{...options,redirect:'error'});
  if(!r.ok)throw Error();
  const data=health?{available:true}:await r.json();
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(health?data:review?{suggestion:data.suggestion}:{translations:data.translations}));
 }catch{
  res.writeHead(health?200:503,{'Content-Type':'application/json'}).end(JSON.stringify({available:false,error:{message:'Model di Mac belum tersedia. Kamus lokal tetap aktif.'}}));
 }finally{if(!health)busy=false}
}
createServer(async(req,res)=>{
 try{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control','no-store');
  if(req.headers.host!=='127.0.0.1:8788')return res.writeHead(403).end();
  const url=new URL(req.url,base),path=decodeURIComponent(url.pathname);
  if(path.startsWith('/local-ai/'))return await ai(req,res,path);
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
  if(path==='/uji-sdk.mjs'&&sdk)return res.writeHead(200,{'Content-Type':'text/javascript'}).end(sdk);
  const file=path==='/'?'index.html':path.slice(1);
  if(!/^(?:(?:assets|data|audio|pdf|documents)\/|(?:config\/uji\.js|index\.html|TSINGSHAN_MANDARIN_HSK1_6\.html|arsip-hsk6\.html|service-worker\.js|manifest\.webmanifest)$)/u.test(file)||file.split('/').some(part=>part.startsWith('.')||part.includes('\\')))return res.writeHead(404).end();
  const mime=mimes[p.extname(file).toLowerCase()],real=fs.realpathSync(p.resolve(root,file));
  if(!mime||!real.startsWith(root+p.sep))return res.writeHead(404).end();
  const {size}=fs.statSync(real);
  res.setHeader('Content-Type',mime);
  res.setHeader('Accept-Ranges','bytes');
  const match=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=match?Number(match[1]):0,end=match?.[2]?Math.min(Number(match[2]),size-1):size-1;
  if(start>end||start<0)return res.writeHead(416).end();
  res.setHeader('Content-Length',end-start+1);
  if(match)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  res.writeHead(match?206:200);
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(real,{start,end}).on('error',()=>res.destroy()).pipe(res);
 }catch{if(!res.headersSent)res.writeHead(404);res.end()}
}).listen(8788,'127.0.0.1',()=>console.log(base+'/#translate'));
