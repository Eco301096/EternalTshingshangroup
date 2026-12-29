/* One public index, retaining aliases for level-specific progress and bookmarks. */
(function(root){
'use strict';
const toneLetters='āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const norm=s=>String(s||'').toLowerCase().normalize('NFC').replace(/u:|[üǖǘǚǜ]/g,'v').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
function toned(s){
 s=s.toLowerCase().normalize('NFC').replace(/u:/g,'ü');
 if(!/[1-5]/.test(s))return s;
 return s.replace(/([a-züv]+)([1-5])/g,(_,syll,num)=>{
  syll=syll.replace('v','ü');let j=syll.indexOf('a');
  if(j<0)j=syll.indexOf('e');if(j<0)j=syll.indexOf('ou');
  if(j<0)j=Math.max(...[...'iouü'].map(c=>syll.lastIndexOf(c)));
  return j<0||num==5?syll:syll.slice(0,j)+toneLetters['aeiouü'.indexOf(syll[j])*4+Number(num)-1]+syll.slice(j+1);
 });
}
const clean=s=>s.replace(/[\s'’·-]/g,'').toLowerCase();
const posMap={'Kata depan':'Preposisi','Kata sambung':'Konjungsi'};
function build(base,adv,chars){
 const terms=new Map(),ids=new Map();
 for(const row of [...base,...adv.additional,...adv.advanced]){
  let w=terms.get(row.hanzi);
  if(!w){
   w={...row,levels:[row.level],uses:row.uses||[],related:row.related||[],sources:[]};terms.set(w.hanzi,w);
  }else if(!w.levels.includes(row.level))w.levels.push(row.level);
  // Preserve the examples for every reading without mutating the source array.
  if(w.sources.length&&row.related?.length)w.related=[...w.related,...row.related];
  w.sources.push(row);ids.set(row.id,w);
 }
 const list=[...terms.values()],radicals=new Set(),classes=new Set(),prefix=new Map();
 const family=['货','货物','货币','售货','退货','送货','发货','货款','卸货','交货','百货'];
 const index=list.map(w=>{
  if(w.level==='HSK7-9'){
   for(const k of ['pinyin','pos','indonesia'])w[k]=[...new Set(w.sources.map(x=>x[k]).filter(Boolean))].join(k==='pinyin'?', ':' / ');
  }
  const hz=w.hanzi,tr=w.traditional||hz;
  // Keep readings and sentence pairs on their own source row. Only ungraded
  // advanced-only cards use these sentences as their primary examples.
  const extraUses=w.sources.filter(s=>s.example).map(s=>({...s.example,jenis:s.pos,makna:s.indonesia,bacaan:s.pinyin,sourceId:s.id}));
  if(w.level==='HSK7-9')w.uses=extraUses;
  const variants=[...new Set([hz,tr,...w.sources.map(s=>s.traditional).filter(Boolean),...(hz==='钟'?['鍾']:[])])];
  const sounds=[...new Set(w.sources.flatMap(x=>x.pinyin.split(/[,/，]/).map(clean)))];
  const pos=[...new Set(w.sources.flatMap(s=>(s.pos||'').split(' / ')).filter(Boolean).map(v=>posMap[v]||v))];
  for(const v of [...pos]){
   if(v==='Frasa kerja')pos.push('Kata kerja');
   if(v==='Frasa nominal')pos.push('Kata benda');
   if(v==='Frasa sifat')pos.push('Kata sifat');
   if(v==='Frasa keterangan')pos.push('Kata keterangan');
   const base=v.match(/^(Kata benda|Kata kerja|Kata sifat|Kata keterangan|Kata bilangan|Partikel)/)?.[0];
   if(base&&!pos.includes(base))pos.push(base);
   if(/^Keterangan /.test(v))pos.push('Kata keterangan');
   if(/^Kata (satuan|bantu bilangan)/.test(v))pos.push('Kata penggolong');
   if(v==='Kata penghubung')pos.push('Konjungsi');
   if(v==='Seruan')pos.push('Kata seru');
  }
  if(['一举两得','画蛇添足','半途而废','自相矛盾','掩耳盗铃','胸有成竹','因地制宜','心灵手巧','无济于事','揠苗助长','无可奈何','爱不释手','走投无路','异口同声','一心一意','光明正大'].includes(hz)){pos.push('Idiom');if(!w.pos)w.pos='Idiom'}
  const radical=[...new Set([...hz].flatMap(z=>[chars[z]?.radical,chars[z]?.kangxi]).filter(Boolean))];
  radical.forEach(r=>radicals.add(r));pos.forEach(r=>classes.add(r));
  const senses=[...new Set([w.indonesia,...w.sources.map(x=>x.indonesia),...w.uses.map(x=>x.makna)].flatMap(s=>(s||'').toLowerCase().split(/[,;\/]/).map(s=>s.trim())).filter(Boolean))];
  const row={w,hz,tr,variants,pos,sounds,plain:sounds.map(norm),radical,senses,rank:family.indexOf(hz),examples:[...w.uses,...w.related,...(w.review?[]:extraUses)].map(a=>a.hanzi+' '+a.indonesia.toLowerCase()).join('\n'),related:w.related.map(a=>a.kata).join(' ')};
  for(const key of new Set(variants.map(s=>s[0]))){if(!prefix.has(key))prefix.set(key,[]);prefix.get(key).push(row)}
  return row;
 });
 let hydrated=false;
 const hydrate=usage=>{
  if(hydrated)return;
  for(const r of index){
   const entry=usage[r.hz];if(!entry)continue;
   Object.assign(r.w,entry);
   r.related=entry.related.map(a=>a.kata).join(' ');
   r.examples+='\n'+[...entry.uses,...entry.related].map(a=>a.hanzi+' '+a.indonesia.toLowerCase()).join('\n');
   r.senses.push(...entry.uses.map(u=>u.makna.toLowerCase()));
  }
  hydrated=true;
 };
 function search(input,{level='',pos='',radical='',direction='zh-id'}={}){
  const q=input.trim().toLowerCase().normalize('NFC'),p=clean(toned(q)),a=norm(p),marked=/[1-5]/.test(q)||p!==norm(p),han=/\p{Script=Han}/u.test(q);
  const results=[];
  const familyMap=new Map([['kerja',['工作','职业','合作','工人','完成']],['pekerja',['工人','员工']],['pekerjaan',['工作','职业']],['mengerjakan',['做','完成']],['dikerjakan',['做','完成']],['kerja sama',['合作']],['bekerja',['工作']]]).get(q);
  for(const r of index){
   if(level&&!r.w.levels.includes(level)||pos&&!r.pos.includes(pos)||radical&&!r.radical.includes(radical))continue;
   let score=99;
   if(!q)score=0;
   else if(han){
    if(r.variants.includes(q))score=0;
    else if(r.variants.some(v=>v.startsWith(q)))score=1;
    else if(r.variants.some(v=>v.includes(q)))score=2;
    else if(r.related.includes(q))score=7;
    else if(r.examples.includes(q))score=8;
    else if(r.radical.includes(q))score=9;
    if((q==='货'||q==='貨')&&r.rank>=0)score=r.rank/15;
   }else{
    const bias=direction==='id-zh'?3:0;
    if(a&&r.sounds.includes(p))score=bias;
    else if(a&&r.plain.includes(a))score=bias+(marked?1:0);
    else if(a&&r.plain.some(s=>s.startsWith(a)))score=3+bias;
    else if(a&&r.plain.some(s=>s.includes(a)))score=5+bias;
    if(r.senses.includes(q))score=Math.min(score,2-bias/1.5);
    else if(r.senses.some(s=>s.startsWith(q)))score=Math.min(score,4-bias);
    else if(r.senses.some(s=>s.includes(q)))score=Math.min(score,6-bias);
    if(score===99&&r.examples.includes(q))score=9;
   }
   if(familyMap?.includes(r.hz))score=-10+familyMap.indexOf(r.hz);
   if(score!==99)results.push({w:r.w,score});
  }
  return results.sort((x,y)=>x.score-y.score||(q?x.w.hanzi.length-y.w.hanzi.length:0)).map(s=>s.w);
 }
 function suggest(q){
  const x=norm(q);if(x.length<3||x.length>32)return [];
  const found=new Set();
  for(const r of index)for(const y of [...r.plain,...r.senses]){
   if(Math.abs(y.length-x.length)>1||y===x)continue;
   let i=0;while(x[i]===y[i]&&i<x.length)i++;
   if(x.slice(i+(x.length>=y.length?1:0))===y.slice(i+(y.length>=x.length?1:0))||x.slice(i,i+2)===y[i+1]+y[i]&&x.slice(i+2)===y.slice(i+2))found.add(y);
   if(found.size===6)return [...found];
  }return [...found];
 }
 function segment(s){
  const out=new Set();
  for(let i=0;i<s.length&&out.size<60;i++){
   const w=prefix.get(s[i])?.filter(r=>r.variants.some(v=>s.startsWith(v,i))).sort((a,b)=>b.hz.length-a.hz.length)[0]?.w;
   if(w)out.add(w);
  }
  return [...out];
 }
 return {list,terms,ids,classes,radicals,search,suggest,hydrate,segment};
}
root.VocabIndex={build,toned,norm};
})(typeof window!=='undefined'?window:globalThis);
