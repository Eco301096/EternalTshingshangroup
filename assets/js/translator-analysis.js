/* All memory below is derived from public teaching materials. No input history. */
(function(root){
'use strict';
const size=x=>Array.from(x).length;
const key=s=>s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ').replace(/[。.]$/u,'').replace(/？$/,'?').replace(/！$/,'!');
const endpoints=()=>root.TSINGSHAN_PREVIEW||{};
const zh=s=>/\p{Script=Han}/u.test(s);
function create(index,chars){
 const lang=root.TranslatorEngine.create(index,chars);
 const grammar=root.TranslatorGrammar;
 const forward=new Map(),reverse=new Map();
 function add(z,i){
  if(!z||!i||!zh(z))return;
  if(!forward.has(key(z)))forward.set(key(z),i);
  if(!reverse.has(key(i)))reverse.set(key(i),z);
 }
 for(const [z,i] of grammar.pairs)add(z,i);
 for(const x of lang.supplements)add(x.zh,x.idText);
 for(const w of index.list){
  for(const x of [...w.uses,...w.related,...w.sources.map(r=>r.example).filter(Boolean)])add(x.hanzi,x.indonesia);
 }
 function lookup(s,dir,script='Hans',mode='sentence'){
  const raw=s.trim(),rev=dir==='id-zh';
  if(!raw)return '';
  const target=rev?reverse:forward;
  const found=target.get(key(raw))||(!rev&&/[^\u0000-\u007f]/.test(raw)&&target.get(key(lang.convert(raw,'Hans'))));
  const word=lang.lookup(raw,dir,script);
  if(mode==='word' && word)return word;
  if(found)return rev?lang.convert(found,script):found;
  return word||null;
 }
 function analyze(text,opts={}){
  const {direction='zh-id',mode='sentence',script='Hans'}=opts;
  const rev=direction==='id-zh';
  const check=!rev?grammar.check(text):null;
  // Keep the source intact, including errors. The corrected preview determines meaning only.
  const original=lang.sentences(text);
  let pos=0;
  const rows=original.map((source,n)=>{
   const start=pos;pos+=size(source);
   const normalized=check?.corrections.length?grammar.check(source).preview:source;
   const translation=lookup(normalized,direction,script,mode);
   return {source,start,end:pos,translation,via:translation?'local':'',n};
  });
  return finalize({text,rows,direction,mode,script,check,cloudGrammar:[],cloudCorrections:[],cloudTokens:[]});
 }
 function finalize(result){
  const {rows,direction,script}=result,rev=direction==='id-zh';
  let full='',offset=0;
  for(const [i,r] of rows.entries()){
   if(rev&&r.translation)r.translation=lang.convert(r.translation,script);
   const first=r.source.match(/^\s*/u)[0],last=r.source.trim()?r.source.match(/\s*$/u)[0]:'';
   const space=!rev&&i&&!/\s$/u.test(full)&&!first&&r.translation?' ':'';
   const part=space+first+(r.translation||'')+last;
   r.targetStart=offset;offset+=size(part);r.targetEnd=offset;
   full+=part;
   r.chinese=rev?r.translation||'':r.source;
   r.indo=rev?r.source:r.translation;
   if(r.parsed!==r.chinese){
    r.tokens=rev?lang.readTarget(r.source,r.chinese):lang.tokens(r.chinese);
    r.parsed=r.chinese;
   }
   r.lead=size(space+first);
  }
  result.complete=rows.every(r=>r.translation!==null);
  result.translation=result.complete?full:null;
  result.chinese=rev?full:result.text;
  if(rev)result.check=grammar.check(full,'target');
  const check=result.check;
  // Include leading / trailing spaces in the target stream as separate tokens.
  const collect=()=>{
   if(!rev)return rows.flatMap(r=>r.tokens.map(t=>({...t,start:t.start+r.start,end:t.end+r.start})));
   const points=Array.from(full),all=[];
   for(const r of rows){
    const start=r.targetStart+r.lead,end=start+size(r.chinese);
    const fill=(a,b)=>{if(a<b)for(const t of lang.tokens(points.slice(a,b).join('')))all.push({...t,start:t.start+a,end:t.end+a})};
    fill(r.targetStart,start);
    for(const t of r.tokens)all.push({...t,start:t.start+start,end:t.end+start});
    fill(end,r.targetEnd);
   }
   return all;
  };
  // A validated contextual result may refine ambiguous senses while retaining local references.
  if(result.cloudTokens.length){
   for(const r of rows)if(r.aiTokens?.length)r.tokens=r.aiTokens;

  }
  result.tokens=collect();
  result.patterns=[...check.grammar,...result.cloudGrammar];
  result.corrections=[...check.corrections];
  for(const c of result.cloudCorrections){
   if(Array.from(result.chinese).slice(c.start,c.end).join('')!==c.original)continue;
   if(!result.corrections.some(x=>x.start===c.start||x.start<c.end&&c.start<x.end))result.corrections.push(c);
  }
  result.corrections.sort((a,b)=>a.start-b.start||a.end-b.end);
  result.preview=grammar.apply(result.chinese,result.corrections);
  result.previewTranslation=result.corrections.length?lang.sentences(result.preview).map(z=>lookup(z,'zh-id')).filter(Boolean):[];
  if(result.previewTranslation.length&&result.previewTranslation.length!==lang.sentences(result.preview).length)result.previewTranslation=[];
  return result;
 }
 function plan(result){
  const blocks=[];let context='';
  for(const row of result.rows){
   if(row.translation!==null){context=row.source;continue}
   // Resume after the last confirmed fragment. Context never escapes the selection.
   const offset=(row.segments||'').length;
   if(offset)context=row.segments;
   for(const part of lang.chunks(row.source.slice(offset),230)){
    const previous=blocks.at(-1);
    if(previous && previous.last===row.n-1 && previous.length+size(part)<=230&&previous.parts.length<12){
     previous.parts.push({row,text:part});previous.length+=size(part);previous.last=row.n;
    }else{
     const pieces=lang.chunks(context,200);
     blocks.push({parts:[{row,text:part}],length:size(part),context:pieces.at(-1)||'',last:row.n});
    }
    context=part;
   }
  }
  return blocks;
 }
 function accept(result,block,values,via,remote){
  if(!Array.isArray(values)||values.length!==block.parts.length)throw Error('Terjemahan tidak utuh.');
  const rev=result.direction==='id-zh';
  if(values.some(x=>typeof x!=='string'||!x.trim()||size(x)>12000|| (rev?!zh(x):!/\p{Script=Latin}/u.test(x))))throw Error('Bahasa hasil belum sesuai. Coba pecah teks menjadi kalimat yang lebih pendek.');
  for(const {row,text} of block.parts){
   if(row.translation!==null||!row.source.startsWith(text,(row.segments||'').length))throw Error('Bagian sudah berubah.');
  }
  for(let i=0;i<values.length;i++){
   const {row,text}=block.parts[i];
   if(row.source!==text){
    row.segments=(row.segments||'')+text;
    row.partial=(row.partial||'')+(!rev&&row.partial?' ':'')+values[i].trim();
    if(row.source!==row.segments)continue;
    row.translation=row.partial;
   }else row.translation=values[i].trim();
   row.via=via;
  }
  finalize(result);
  if(remote&&block.parts.every(x=>x.row.source===x.text)){
   const start=block.parts[0].row.start;
   const side=rev?'target':'source';
   for(const [i,{row}] of block.parts.entries()){
    const s=remote.sentences[i],basis=rev?s.targetStart:s.start,limit=rev?s.targetEnd:s.end;
    if(!rev&&s.text!==row.source)continue;
    if(rev&&s.translation!==row.translation)continue;
    const add=rev?row.targetEnd-size(row.translation)-size(row.source.match(/\s*$/)[0])-basis:start;
    const prev=rev?remote.targetTokens:remote.tokens;
    const rich=prev.filter(t=>t.start>=basis&&t.end<=limit).map(t=>{
     const reference=lang.tokens(t.text);
     const base=reference.length===1?reference[0]:{};
     return {...base,...t,start:t.start-basis,end:t.end-basis,hanzi:base.hanzi||t.text,wordId:base.wordId};
    });
    if(rich.map(t=>t.text).join('')===row.chinese){row.aiTokens=rich;result.cloudTokens.push(row.n)}
    for(const [arr,out] of [[remote.corrections,result.cloudCorrections],[remote.grammar,result.cloudGrammar]]){
     for(const c of arr)if(c.side===side&&c.start>=basis&&c.end<=limit){
      const part=Array.from(result.chinese).slice(c.start+add,c.end+add).join('');
      if(c.original!=null&&part!==c.original)continue;
      out.push({...c,start:c.start+add,end:c.end+add,ai:true});
     }
    }
   }
   finalize(result);
  }
 }
 return {lang,lookup,analyze,finalize,plan,accept,count:forward.size};
}
function checkResponse(q,j){
 if(!j||j.sourceText!==q.sourceText||j.requestId!==q.requestId||j.version!==1||j.direction!==q.direction||
  !j.translation||!Array.isArray(j.grammar)||!Array.isArray(j.corrections)||!Array.isArray(j.targetTokens))throw Error('Respons analisis tidak sesuai.');
 const cover=(items,text)=>{
  if(!Array.isArray(items)||!items.length)throw Error('Hasil analisis kosong.');
  let at=0;const points=Array.from(text);
  for(const r of items){
   if(!Number.isInteger(r.end)||r.start!==at||r.end<=at||r.end>points.length||points.slice(at,r.end).join('')!==r.text)throw Error('Posisi teks tidak cocok.');
   at=r.end;
  }
  if(at!==points.length)throw Error('Ada bagian teks yang hilang.');
 };
 cover(j.sentences,q.sourceText);cover(j.tokens,q.sourceText);
 cover(j.sentences.map(x=>({start:x.targetStart,end:x.targetEnd,text:x.translation})),j.translation);
 if(q.direction==='id-zh')cover(j.targetTokens,j.translation);
 return j;
}
async function fetchJSON(url,data,options={}){
 const {signal,headers={},timeout=45000}=options;
 const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,timeout);
 if(signal?.aborted)cancel();
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  const res=await fetch(url,{method:data?'POST':'GET',headers:{...headers,...(data?{'Content-Type':'application/json'}:{})},
   body:data?JSON.stringify(data):undefined,signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  const j=await res.json();
  if(!res.ok)throw Error(j.error?.message||'Analisis tidak tersedia. Kamus lokal masih dapat digunakan.');
  return j;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
function gateway(){
 let guest;
 async function headers(signal){
  const user=root.TsingshanAuth?.current?.();
  if(user){
   if(endpoints().loopback)throw Error('Akun simulasi hanya berlaku di perangkat ini. Gunakan mode lokal.');
   const token=await user.getIdToken();
   if(root.TsingshanAuth?.current?.()?.uid!==user.uid)throw Error('Sesi telah berubah.');
   return {Authorization:'Bearer '+token};
  }
  if(!guest||Date.parse(guest.expiresAt)<=Date.now()+5000)guest=await fetchJSON(endpoints().api+'/v1/guest-session',{}, {signal,timeout:5000});
  return {'X-Guest-Ticket':guest.ticket};
 }
 return {
  async quota(signal){
   if(!endpoints().api)return {available:false};
   return fetchJSON(endpoints().api+'/v1/quota',null,{headers:await headers(signal),signal,timeout:5000});
  },
  async send(result,block,signal,consent=false){
   if(!consent||!endpoints().external||!endpoints().api)throw Error('Layanan eksternal belum diizinkan.');
   const q={version:1,requestId:crypto.randomUUID(),sourceText:block.parts.map(p=>p.text).join(''),direction:result.direction,mode:result.mode,script:result.script,
    context:block.context,checkGrammar:true,allowExternalAI:true};
   const res=await fetchJSON(endpoints().api+'/v1/analyze',q,{headers:await headers(signal),signal});
   return checkResponse(q,res);
  },
  clear(){guest=null}
 };
}
root.TranslationAnalysis={create,checkResponse,gateway,fetchJSON};
})(typeof window==='undefined'?globalThis:window);
