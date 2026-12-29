/* Word detail. Public dictionary entries are read-only. All imported text is inserted
   as text nodes, including notes, examples and query strings. */
(function () {
'use strict';
const md=()=>window.MD||{}, t=(id,zh)=>md().t?.(id,zh)??id;
const chinese=()=>t('id','zh')==='zh', learnId=()=>md().direction?.()==='id-zh';
const text=x=>Array.isArray(x)?x.filter(Boolean).join(' · '):String(x??'');
function el(tag,css,...contents) {
  const n=document.createElement(tag);
  if(css)n.className=css;
  for(const v of contents.flat())if(v!==null&&v!==undefined&&v!==false)n.append(v);
  return n;
}
const div=(cls,...kids)=>el('div',cls,...kids);
const muted=(...kids)=>el('p','dt-muted',...kids);
const title=(...kids)=>el('h3','dt-title',...kids);
const tag=s=>s?el('span','dt-label',s):null;
const wordText=(s,cls='')=>el('span','dt-zi '+cls,s);
const stack=(...kids)=>div('dt-stack',...kids);
const row=(...kids)=>div('dt-row',...kids);
const box=(...kids)=>el('section','dt-box',...kids);
function btn(label,fn,cls=''){
  const b=el('button','dt-btn '+cls,label);
  b.type='button'; b.addEventListener('click',fn);
  return b;
}
function icon(name,label,fn) {
  const paths={
    sound:'M11 5 6 9H3v6h3l5 4z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14',
    copy:'M9 9h11v12H9z M15 6V3H4v12h2', 
    expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    graph:'M5 7a3 3 0 1 0 0-.01M16 5a3 3 0 1 0 0-.01M12 18a3 3 0 1 0 0-.01M8 6l5-1M6 10l4 5M15 8l-2 7'
  };
  const svg=svgEl('svg',{viewBox:'0 0 24 24','aria-hidden':'true',width:20,height:20});
  svg.append(svgEl('path',{d:paths[name],fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));
  const b=btn(svg,fn,'dt-icon');b.title=label;b.setAttribute('aria-label',label);return b;
}
function svgEl(tag,attrs){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  return n;
}
function audio(s,id=false){
  if(!s||!md().speak)return null;
  return icon('sound',(id?t('Dengarkan bahasa Indonesia','听印尼语'):t('Dengarkan Mandarin','听中文'))+' · '+s,()=>md().speak(s,id?'id-ID':'zh-CN'));
}
function marked(s,target) {
  if(!target||!s)return s||'';
  const n=el('span','');s.split(target).forEach((part,i)=>{if(i)n.append(el('mark','',target));n.append(part)});return n;
}
function sample(x,target){
  if(!x?.hanzi||!x.indonesia)return null;
  const zh=div('dt-line',wordText(marked(x.hanzi,target)),audio(x.hanzi));
  const id=div('dt-line',el('span','',x.indonesia),audio(x.indonesia,true));
  const mandarin=div('dt-zh',zh,x.pinyin&&el('div','dt-pinyin',x.pinyin));
  return div('dt-example',...(learnId()?[id,mandarin]:[mandarin,id]));
}
function more(label,children,open=false){
  const d=el('details','dt-more',el('summary','',label),stack(...children));d.open=open;return d;
}
function page(nodes,step=5,cls='dt-grid'){
  const list=div(cls),outer=stack(list);
  const next=btn(t('Lihat lebih banyak','查看更多'),add,'dt-more-btn');
  let index=0;
  function add(){
    list.append(...nodes.slice(index,index+step).map(f=>f()).filter(Boolean));index+=step;
    if(index>=nodes.length)next.remove();
    else next.textContent=t('Lihat lebih banyak','查看更多')+' ('+(nodes.length-index)+')';
  }
  outer.append(next);add();return outer;
}
function speechClass(raw){
  const s=text(raw);
  if(!s)return '';
  if(s.includes(' / ')&&chinese())return [...new Set(s.split(' / ').map(speechClass))].join(' / ');
  const words=[[/frasa nominal/i,'名词短语'],[/frasa sifat/i,'形容词短语'],[/frasa keterangan/i,'副词短语'],[/benda waktu|keterangan waktu/i,'时间词'],[/benda tempat|benda arah/i,'处所词'],[/benda|nominal/i,'名词'],[/kerja bantu|modal/i,'能愿动词'],[/frasa kerja/i,'动词短语'],[/kerja/i,'动词'],[/sifat/i,'形容词'],[/keterangan/i,'副词'],[/ganti|tanya|tunjuk/i,'代词'],[/depan|preposisi/i,'介词'],[/sambung|konjungsi/i,'连词'],[/bantu bilangan|penggolong|satuan/i,'量词'],[/partikel/i,'助词'],[/bilangan/i,'数词'],[/idiom/i,'成语'],[/seru/i,'叹词'],[/sapaan/i,'称谓语'],[/pelengkap/i,'补语'],[/ungkapan/i,'惯用语']];
  const mapped=words.find(([re])=>re.test(s));
  if(mapped)return t(s,mapped[1]);
  return s;
}
const meanings=w=>Array.isArray(w?.uses)?w.uses:[];
const relations=w=>Array.isArray(w?.related)?w.related:[];
const pos=w=>[...new Set(meanings(w).map(u=>speechClass(u.jenis)).filter(Boolean))].join(' · ')||speechClass(w?.pos);
const vocab=()=>md().words?.()||[];
const charInfo=zi=>md().chars?.[zi]||{};
const find=han=>md().find?.(han);
const traditional=w=>w.traditional||([...w.hanzi].every(c=>charInfo(c).traditional)?[...w.hanzi].map(c=>charInfo(c).traditional).join(''):'');
const stateLabel=w=>w.status||w.validation||'';
function levelText(w){
  return [...new Set([w.level,...(Array.isArray(w.levels)?w.levels:[])].filter(Boolean))].map(v=>v==='Tambahan'?t('Tambahan','补充词'):String(v).replace(/^HSK\s*/,'HSK ')).join(' · ');
}
function standard(w){
  return text(w.standard||w.standar||w.sourceStandard)||(w.level==='HSK7-9'?t('Kelompok tingkat lanjut','高等合并级别'):/^HSK[1-6]$/.test(w.level)?t('Daftar awal HSK 1–6','原 HSK 1–6 词表'):'');
}
function relationKind(r){
  const type=r.jenis||'';
  if(/sinonim|近义/i.test(type))return 'syn';
  if(/antonim|反义/i.test(type))return 'ant';
  if(/majemuk|复合/i.test(type))return 'compound';
  if(/frasa|词组|短语/i.test(type))return 'phrase';
  if(/kolokasi|搭配/i.test(type))return 'collocation';
  if(/negatif|kontras|否定/i.test(type))return 'negative';
  if(/bacaan|读音/i.test(type))return 'reading';
  return 'semantic';
}
const groups={
  syn:['Sinonim kontekstual','近义词','#148265'],
  ant:['Antonim kontekstual','反义词','#c55249'],
  compound:['Kata majemuk','复合词','#a0620c'],
  phrase:['Frasa','短语','#87538d'],
  collocation:['Kolokasi','搭配','#3974bc'],
  semantic:['Terkait makna','语义相关','#7662b8'],
  negative:['Bentuk negatif','否定形式','#b45467'],
  reading:['Bacaan lain','其他读音','#47858f'],
  common:['Karakter sama','含相同汉字','#548179']
};
const kindLabel=k=>t(groups[k][0],groups[k][1]);
function relatedEntry(w,r,k){
  const match=find(r.kata);
  if(match)return match;
  const use={jenis:r.kelas||r.pos||'',makna:r.catatan||'',hanzi:r.hanzi,pinyin:r.pinyin,indonesia:r.indonesia};
  return {id:'relation-'+r.kata,hanzi:r.kata,pinyin:r.kataPinyin||'',indonesia:r.catatan||'',level:'Tambahan',uses:r.hanzi?[use]:[],related:[{jenis:'Kata terkait',kata:w.hanzi,kataPinyin:w.pinyin,catatan:w.indonesia}],_from:w.hanzi,_kind:k};
}
function overlapping(w,filter,limit=80){
  const chars=new Set(filter?[filter]:[...w.hanzi].filter(c=>/\p{Script=Han}/u.test(c)));
  const seen=new Set([w.hanzi]),out=[];
  if(!chars.size)return out;
  for(const entry of vocab()){
    if(seen.has(entry.hanzi)||![...entry.hanzi].some(c=>chars.has(c)))continue;
    seen.add(entry.hanzi);out.push({kind:'common',word:entry});
    if(out.length===limit)break;
  }
  return out.sort((a,b)=>a.word.hanzi.length-b.word.hanzi.length);
}
function neighbors(w,includeCommon=true){
  const seen=new Set([w.hanzi]),all=[];
  for(const r of relations(w)){
    if(!r.kata||r.kata===w.hanzi)continue;
    const k=relationKind(r);
    if(all.some(n=>n.kind===k&&n.word.hanzi===r.kata))continue;
    all.push({kind:k,word:relatedEntry(w,r,k),source:r});seen.add(r.kata);
  }
  if(includeCommon)for(const n of overlapping(w))if(!seen.has(n.word.hanzi))all.push(n);
  return all;
}
function card({word:w,source:r},focus=''){
  const label=w.hanzi;
  const chip=btn([wordText(marked(label,focus)),el('span','dt-pinyin',r?.kataPinyin||w.pinyin||''),el('span','dt-gloss',r?.catatan||w.indonesia||t('Arti perlu ditinjau','释义待核对'))],()=>md().open(w),'dt-chip');
  chip.setAttribute('aria-label',t('Buka ','查看')+label);
  return chip;
}
function blocks(entries,focus='',step=5){
  const list=stack();
  for(const k of Object.keys(groups)){
    const subset=entries.filter(n=>n.kind===k);
    if(!subset.length)continue;
    const heading=title(el('i','dt-dot'),kindLabel(k),el('small','dt-count',String(subset.length)));
    heading.style.setProperty('--dt-rel',groups[k][2]);
    list.append(box(heading,page(subset.map(n=>()=>card(n,focus)),step)));
  }
  return list;
}
function relationNotice(w){
  const has=key=>relations(w).some(r=>relationKind(r)===key);
  const missing=['syn','ant'].filter(k=>!has(k)).map(kindLabel).join(' · ');
  return missing?muted(t('Belum ada contoh terverifikasi untuk kategori berikut. ','暂无经核实的相关例句。')+missing):null;
}
function wordView(w,change){
  const list=stack(), uses=meanings(w);
  const seen=new Map();
  for(const u of uses){
    const pronunciation=u.bacaan||u.reading||u.jenis?.split(' · ')[1]||w.pinyin||'';
    if(!seen.has(pronunciation))seen.set(pronunciation,[]);
    seen.get(pronunciation).push(u);
  }
  for(const [reading,entries] of seen){
    const segment=box(title(reading||w.hanzi));
    for(const u of entries){
      segment.append(div('dt-sense',row(tag(speechClass(u.jenis)),u.ragam&&tag(u.ragam),el('strong','',u.makna||w.indonesia||'')),sample(u,w.hanzi),u.penjelasan&&muted(u.penjelasan)));
    }
    list.append(segment);
  }
  const refs=(w.sources||[]).filter(s=>s.level==='HSK7-9');
  if(refs.length){
    const ref=box(title(t('HSK 7–9 · Daftar sumber','HSK 7–9 · 词表记录')),muted(t('Arti dan kelas pada daftar lanjutan masih dalam peninjauan.','高等词表的释义与词性仍在校对。')));
    for(const s of refs)ref.append(div('dt-sense',row(tag(s.pinyin),s.pos&&tag(speechClass(s.pos)),muted('#'+s.number+' · '+t('hlm. ','页 ')+s.sourcePage)),s.indonesia?el('strong','',s.indonesia):muted(t('Arti pada daftar awal perlu dicocokkan dengan makna tingkat lanjut.','旧版释义与高等词义仍需核对。')),s.example&&!uses.some(u=>u.sourceId===s.id||u.hanzi===s.example.hanzi)&&sample(s.example,w.hanzi)));
    list.append(ref);
  }
  if(!uses.length)list.append(box(muted(t('Contoh dan kelas kata per makna masih perlu diperiksa.','分义例句与词性待核对。'))));
  const items=neighbors(w,false);
  const sets=items.filter(x=>/^(syn|ant|semantic|negative)$/.test(x.kind));
  const preview=box(title(t('Hubungan kata','词语关联')),muted(t('Bandingkan makna dalam kalimat sebelum menukar dua kata.','近义词不一定能互换，请结合例句辨析。')));
  if(sets.length){
    preview.append(blocks(sets,'',3));
    const examples=sets.filter(n=>['syn','ant'].includes(n.kind)&&n.source?.hanzi&&n.source?.indonesia);
    if(examples.length){
      const more=el('details','dt-relations',el('summary','',t('Contoh sinonim dan antonim','近反义词例句')+' ('+examples.length+')'));
      more.append(page(examples.map(({kind,source:r})=>()=>div('dt-sense',row(tag(kindLabel(kind)),wordText(r.kata)),muted(r.catatan),sample(r,r.kata))),3,'dt-stack'));
      preview.append(more);
    }
  }
  const warning=relationNotice(w);if(warning)preview.append(warning);
  preview.append(row(btn(t('Lihat graf','查看图谱'),()=>change('graph'),'dt-primary'),btn(t('Bandingkan','词语辨析'),()=>change('compare'))));
  const phrases=items.filter(x=>/^(compound|phrase|collocation)$/.test(x.kind));
  if(phrases.length)list.append(blocks(phrases,w.hanzi,4));
  const src=[standard(w),w.sourcePage&&t('Halaman ','第 ')+w.sourcePage+t('',' 页'),w._from&&kindLabel(w._kind)+' · '+w._from].filter(Boolean);
  if(src.length)list.append(muted(src.join(' · ')));
  return div('dt-split',list,stack(preview));
}
function examplesView(w,phrasesOnly=false) {
  const list=stack();
  const entries=relations(w).filter(r=>!phrasesOnly||/^(compound|phrase|collocation)$/.test(relationKind(r)));
  const uses=meanings(w);
  const extra=(w.sources||[]).filter(s=>s.example&&!uses.some(u=>u.sourceId===s.id||u.hanzi===s.example.hanzi)).map(s=>({...s.example,jenis:s.pos,makna:s.indonesia}));
  // A short phrase may use the headword's sentence. Keep it on the phrase tab
  // and present that sentence just once on the combined examples tab.
  const primary=[...uses,...extra];
  const all=phrasesOnly?entries:[...primary,...entries.filter(r=>relationKind(r)!=='phrase'||!primary.some(u=>u.hanzi===r.hanzi&&u.indonesia===r.indonesia))];
  const examples=all.filter(x=>x.hanzi&&x.indonesia);
  if(phrasesOnly&&entries.length)list.append(blocks(entries.map(r=>({kind:relationKind(r),word:relatedEntry(w,r,relationKind(r)),source:r})),w.hanzi));
  if(examples.length){
    list.append(title(t('Kalimat dalam konteks','语境例句'),tag(String(examples.length))),page(examples.map(u=>()=>box(row(tag(u.kata?kindLabel(relationKind(u)):speechClass(u.jenis)),u.kata?wordText(u.kata):null,u.makna||u.catatan||''),sample(u,u.kata||w.hanzi))),6,'dt-columns'));
  } else list.append(box(muted(t('Belum ada contoh terverifikasi di kategori ini.','此类例句待核对。'))));
  return list;
}

/* SVG graph, with one transform for zoom/pan. Breadth-first sampling prevents a
   long collocation list from hiding synonyms or antonyms on a small screen. */
function graph(host,initial) {
  const canvas=div('dt-graph-canvas');
  const shell=div('dt-graph dt-stack');
  const info=div('dt-pick');
  info.setAttribute('aria-live','polite');
  const controls=row(),modeBar=row(),filterBar=row(),footer=row();
  const narrow=()=>canvas.clientWidth>0&&canvas.clientWidth<580;
  let root=initial,selected=null,nodes=[],previous=[],edges=neighbors(root);
  let mode='graph',showTone=true,filter='',maxNodes=8,offset=0,zoom=1,dx=0,dy=0,layer=null,view=[0,0],activePointer=null;
  function control(label,fn,title){
    const b=btn(label,fn); if(title){b.title=title;b.setAttribute('aria-label',title)}
    return b;
  }
  const prior=control('←',()=>{if(previous.length)center(previous.pop(),false)},t('Kembali ke pusat sebelumnya','返回上一个中心词'));
  const free=control(t('Graf','图谱'),()=>{mode='graph';draw(true)});
  const tree=control(t('Pohon','树状图'),()=>{mode='tree';draw(true)});
  const toggle=control(t('Pinyin','拼音'),()=>{showTone=!showTone;draw(false)});
  const reset=control(t('Atur ulang','复位'),()=>{zoom=1;dx=dy=0;move()});
  const full=icon('expand',t('Layar penuh','全屏'),expand);
  const exit=btn(t('Tutup','关闭'),()=>dialog.close());
  const previousPage=control('‹',()=>{offset=Math.max(0,offset-(narrow()&&maxNodes===8?6:maxNodes));draw(true)},t('Sebelumnya','上一组'));
  const nextPage=control('›',()=>{offset+=(narrow()&&maxNodes===8?6:maxNodes);draw(true)},t('Berikutnya','下一组'));
  const moreNodes=btn(t('Lebih banyak','展开更多'),()=>{maxNodes=Math.min(maxNodes+4,16);draw(true)});
  const count=el('span','dt-muted');
  const dialog=el('dialog','dt-view dt-dialog');
  dialog.setAttribute('aria-label',t('Graf kosakata','词汇图谱'));
  function expand(){
    if(typeof dialog.showModal!=='function'){shell.classList.toggle('dt-expanded');draw(true);return}
    if(dialog.open){dialog.close();return}
    host.append(dialog);dialog.append(shell);dialog.showModal();
    exit.hidden=false;full.hidden=true;draw(true);exit.focus();
  }
  dialog.addEventListener('close',()=>{
    if(!dialog.contains(shell))return;
    host.append(shell);dialog.remove();exit.hidden=true;full.hidden=false;draw(true);full.focus();
  });
  exit.hidden=true;
  modeBar.append(prior,free,tree,toggle);
  controls.append(control('−',()=>scale(.82),t('Perkecil','缩小')),control('+',()=>scale(1.22),t('Perbesar','放大')),reset,full,exit);
  footer.append(previousPage,count,nextPage,moreNodes);
  const caption=title(t('Peta kata','词汇图谱'),wordText(root.hanzi));
  const captionWord=caption.lastChild;
  shell.append(div('dt-bar',caption,modeBar),filterBar,canvas,div('dt-bar',controls,footer),info);
  host.replaceChildren(shell);
  function scale(factor){zoom=Math.max(.5,Math.min(4,zoom*factor));move()}
  function move(){layer?.setAttribute('transform','translate('+(view[0]/2+dx)+' '+(view[1]/2+dy)+') scale('+zoom+')')}
  function center(w,push=true){
    if(push&&w.hanzi!==root.hanzi)previous.push(root);
    root=w;edges=neighbors(w);filter='';maxNodes=8;offset=0;buildFilters();draw(true);
  }
  function buildFilters(){
    filterBar.replaceChildren();
    for(const k of ['',...Object.keys(groups).filter(key=>edges.some(e=>e.kind===key))]){
      const button=btn(k?[el('i','dt-dot'),kindLabel(k)]:t('Semua','全部'),()=>{
        filter=k;offset=0;maxNodes=8;draw(true);
      },'dt-filter');
      if(k)button.style.setProperty('--dt-rel',groups[k][2]);
      button.dataset.kind=k;filterBar.append(button);
    }
  }
  function choose(item,node){
    selected=item;const {word:w,kind,source}=item;
    for(const n of nodes)n.setAttribute('aria-pressed',String(n===node));
    const labels=row(tag(kind?kindLabel(kind):t('Pusat','中心词')),wordText(w.hanzi),w.pinyin||'',audio(w.hanzi));
    const desc=div('dt-pick-text',labels,el('p','',w.indonesia||t('Arti belum diverifikasi','释义待核对')));
    if(source?.catatan&&source.catatan!==w.indonesia)desc.append(muted(source.catatan));
    desc.append(muted(pos(w)||t('Kelas kata perlu ditinjau','词性待核对')));
    const actions=row();
    if(w.hanzi!==root.hanzi)actions.append(btn(t('Jadikan pusat','设为中心'),()=>center(w),'dt-primary'));
    actions.append(btn(t('Buka detail','查看详情'),()=>{
      if(dialog.open)dialog.close();
      md().open(w,'word');
    }));
    info.replaceChildren(desc,actions);
  }
  function sparse(raw){
    if(filter)return raw.filter(e=>e.kind===filter);
    const buckets=new Map();
    for(const e of raw){
      if(!buckets.has(e.kind))buckets.set(e.kind,[]);
      buckets.get(e.kind).push(e);
    }
    const sorted=[];
    for(let k=0;sorted.length<raw.length;k++)for(const group of buckets.values())if(group[k])sorted.push(group[k]);
    return sorted;
  }
  function draw(resetView){
    if(resetView){dx=dy=0;zoom=1;selected=null}
    captionWord.textContent=root.hanzi;
    prior.disabled=!previous.length;
    for(const [b,on] of [[tree,mode==='tree'],[free,mode==='graph'],[toggle,showTone]])b.setAttribute('aria-pressed',String(on));
    for(const b of filterBar.children)b.setAttribute('aria-pressed',String(filter===b.dataset.kind));
    const raw=sparse(edges);
    const perPage=narrow()&&maxNodes===8?6:maxNodes;
    if(offset>=raw.length)offset=0;
    const items=raw.slice(offset,offset+perPage);

    previousPage.disabled=offset===0;
    nextPage.disabled=offset+perPage>=raw.length;
    moreNodes.hidden=maxNodes>=16||nextPage.disabled;
    count.textContent=raw.length?(offset+1)+'–'+(offset+items.length)+' / '+raw.length:'0';
    if(!items.length){
      canvas.replaceChildren(muted(t('Belum ada hubungan terverifikasi untuk kata ini.','暂无已核实的关联词。')));info.replaceChildren();
      return;
    }
    const n=items.length,isTree=mode==='tree',small=narrow();
    const wide=Math.max(...[root,...items.map(i=>i.word)].map(w=>Math.max([...w.hanzi].length*18,(w.pinyin||'').length*6.5)));
    const bw=Math.max(96,Math.min(186,wide+22)),bh=showTone?54:42;
    const rx=Math.max(bw+24,(n/8)*(bw+30)),ry=Math.max(bh*2.3,(n/8)*147);
    const span=Math.max(1,n-1)*(bh+12);
    view=isTree?[bw*2+78,span+bh+18]:[rx*2+bw+24,ry*2+bh+30];
    canvas.style.height=Math.min(dialog.open?640:480,Math.max(270,(canvas.clientWidth||520)*view[1]/view[0]))+'px';
    const svg=svgEl('svg',{viewBox:'0 0 '+view.join(' '),width:'100%',height:'100%',role:'group','aria-label':t('Pilih kata yang terhubung','选择关联词')});
    layer=svgEl('g',{});nodes=[];svg.append(layer);move();
    const x0=isTree?-(bw/2+26):0;
    const pts=items.map((item,i)=>{
      const angle=2*Math.PI*i/n-Math.PI/2+(n%2===0?Math.PI/n:0);
      return isTree?[-x0,(i-(n-1)/2)*(bh+12)]:[rx*Math.cos(angle),ry*Math.sin(angle)];
    });
    const paths=svgEl('g',{'aria-hidden':'true'});
    layer.append(paths);
    for(const [i,[x,y]] of pts.entries()){
      const k=items[i].kind;
      const d=isTree?'M'+x0+' 0 H -8 Q 0 0 0 '+(y<0?-8:Math.min(8,y))+' L 0 '+y+' H '+x:'M0 0L'+x+' '+y;
      paths.append(svgEl('path',{d,fill:'none',stroke:groups[k][2],'stroke-width':2,'stroke-dasharray':k==='ant'?'6 5':k==='common'?'2 3':'none',opacity:'.82'}));
    }
    const node=(item,x,y)=>{
      const w=item.word,k=item.kind;
      const group=svgEl('g',{transform:'translate('+x+' '+y+')',class:'dt-node'+(k?'':' dt-center'),role:'button',tabindex:'0','aria-label':[w.hanzi,w.pinyin,k?kindLabel(k):t('Pusat','中心词')].filter(Boolean).join(' · ')});
      group.append(svgEl('rect',{x:-bw/2,y:-bh/2,width:bw,height:bh,rx:12,stroke:k?groups[k][2]:'#dba609','stroke-width':2}));
      for(const [s,yy,size] of [[w.hanzi,showTone&&w.pinyin?-2:6,18],[showTone&&w.pinyin,17,12]])if(s){
        const label=svgEl('text',{'text-anchor':'middle',y:yy,'font-size':size,class:size===18?'dt-node-word':'dt-node-tone'});
        label.textContent=s;
        if([...s].length*size*(size===18?1:.57)>bw-12){
          label.setAttribute('textLength',bw-12);label.setAttribute('lengthAdjust','spacingAndGlyphs');
        }
        group.append(label);
      }
      group.addEventListener('click',()=>{if(!moved)choose(item,group)});
      group.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(item,group)}});
      nodes.push(group);layer.append(group);
    };
    const rootItem={word:root,kind:''};
    node(rootItem,x0,0);items.forEach((item,i)=>node(item,...pts[i]));
    canvas.replaceChildren(svg);
    const idx=items.indexOf(selected);choose(idx<0?rootItem:selected,nodes[idx+1]);
  }
  let moved=false;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    moved=false;activePointer={x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',e=>{
    const start=activePointer;if(!start||start.id!==e.pointerId)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(!moved&&Math.abs(x)+Math.abs(y)<6)return;
    if(!moved)canvas.setPointerCapture?.(e.pointerId);
    moved=true;
    const r=canvas.getBoundingClientRect(),ratio=Math.max(view[0]/r.width,view[1]/r.height);
    dx=start.dx+x*ratio;dy=start.dy+y*ratio;move();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{activePointer=null});
  canvas.addEventListener('pointerleave',()=>{if(!moved)activePointer=null});
  canvas.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();scale(e.deltaY<0?1.12:.89)},{passive:false});
  buildFilters();draw(true);
  return {center,draw};
}

/* Contrast pairs have separate examples because replacing one word with
   another frequently requires a change of syntax. */
const pairs=[
  ['和','与',['Menghubungkan dua unsur setara.','连接两个并列的成分。'],
    ['Konjungsi · netral dalam percakapan dan tulisan','连词 · 口语和书面语均可','A + 和 + B','我和朋友去看电影。','Wǒ hé péngyou qù kàn diànyǐng.','Saya pergi menonton film bersama teman.'],
    ['Konjungsi · lazim dalam judul dan tulisan resmi','连词 · 常用于标题、公文','A + 与 + B','教育与科技同样重要。','Jiàoyù yǔ kējì tóngyàng zhòngyào.','Pendidikan dan teknologi sama pentingnya.'],
    ['Pilih 和 untuk percakapan. 与 lebih resmi. Jangan ganti 和 dalam kata tetap seperti 和平.','日常对话常用和，正式并列可用与。和平中的和不能替换。']],
  ['能力','技能',['Keduanya membahas apa yang dapat dilakukan seseorang.','都可说明一个人能做什么。'],
    ['Nomina · kemampuan umum, dalam ragam netral','名词 · 通用，泛指做事的能力','有能力 + 动词短语','她有能力带好团队。','Tā yǒu nénglì dài hǎo tuánduì.','Dia mampu memimpin tim dengan baik.'],
    ['Nomina · keterampilan khusus melalui latihan, lazim di tempat kerja','名词 · 常用于培训与工作，指练成的具体本领','掌握 + 技能','他掌握了焊接技能。','Tā zhǎngwò le hànjiē jìnéng.','Dia menguasai keterampilan mengelas.'],
    ['Ingat 有能力做… untuk mampu melakukan sesuatu. Sebut teknik tertentu dengan 技能, misalnya 焊接技能.','有能力做某事。说具体技术时用技能，如焊接技能。']],
  ['了解','理解',['Keduanya berkaitan dengan pemahaman.','都涉及认知和了解。'],
    ['Verba · mengetahui fakta atau keadaan, netral','动词 · 中性，知道情况','了解 + 情况','我想了解一下情况。','Wǒ xiǎng liǎojiě yíxià qíngkuàng.','Saya ingin mengetahui situasinya.'],
    ['Verba · memahami maksud atau alasan, netral','动词 · 中性，明白原因或感受','理解 + 想法','我理解你的想法。','Wǒ lǐjiě nǐ de xiǎngfǎ.','Saya memahami pemikiranmu.'],
    ['Untuk mencari informasi, gunakan 了解. Untuk memahami sudut pandang, pilih 理解. Keduanya dapat menyertai 人 dengan nuansa berbeda.','了解侧重知道事实，理解侧重明白想法。说到人时两者都可以，侧重点不同。']],
  ['适合','合适',['Keduanya menyatakan kecocokan.','都表示适宜。'],
    ['Verba · diikuti sasaran kecocokan, netral','动词 · 中性，后接适用对象','A + 适合 + B','这件衣服很适合你。','Zhè jiàn yīfu hěn shìhé nǐ.','Baju ini sangat cocok untukmu.'],
    ['Adjektiva · menilai kecocokan, netral','形容词 · 中性，描述是否合宜','A + 很 + 合适','这个时间很合适。','Zhège shíjiān hěn héshì.','Waktu ini pas sekali.'],
    ['Hindari 很合适你. Gunakan 很适合你 atau 对你来说很合适. Cari objek setelah kata.','一般不说很合适你。可说很适合你或对你来说很合适。看后面是否直接带宾语。']],
  ['发现','发明',['Keduanya dapat berarti menemukan dalam bahasa Indonesia.','印尼语中都可能译成 menemukan。'],
    ['Verba · menyadari sesuatu yang sudah ada, netral','动词 · 中性，找到已存在的事物','发现 + 问题','我发现了一个问题。','Wǒ fāxiàn le yí ge wèntí.','Saya menemukan sebuah masalah.'],
    ['Verba atau nomina · menciptakan sesuatu yang baru, sering teknis','动词或名词 · 常见于科技语境，创造新事物','发明 + 工具','她发明了一种新工具。','Tā fāmíng le yì zhǒng xīn gōngjù.','Dia menciptakan alat baru.'],
    ['Ingat bahwa masalah ditemukan dengan 发现. Alat yang dirancang dari awal dapat menjadi 发明.','发现问题，发明工具。区分找到原有的东西和创造新事物。']],
  ['认为','以为',['Menyampaikan pendapat atau dugaan.','都可以表达个人的判断。'],
    ['Verba · penilaian atau pendapat, netral hingga resmi','动词 · 通用，也用于正式意见','认为 + 判断','我认为这个办法可行。','Wǒ rènwéi zhège bànfǎ kěxíng.','Menurut saya cara ini bisa dilaksanakan.'],
    ['Verba · sangkaan awal yang sering ternyata keliru, lisan maupun tulisan','动词 · 口语和书面语均可，常指原先的猜想','原以为…，没想到…','我以为今天是周五。','Wǒ yǐwéi jīntiān shì zhōuwǔ.','Saya kira hari ini Jumat.'],
    ['Jika ada 没想到, lihat apakah sangkaan awal berubah. 以为 sering menandai dugaan keliru, tetapi tidak selalu demikian.','看到没想到，可检查前面是否为原先的猜想。以为常暗示误解，但并非必然。']],
  ['必须','必需',['Keduanya dibaca bìxū dan menyatakan keharusan atau kebutuhan.','都读 bìxū，表示必要性。'],
    ['Adverbia · tindakan wajib, umum dalam instruksi','副词 · 常用于规定和要求','必须 + 动词','你必须戴安全帽。','Nǐ bìxū dài ānquánmào.','Kamu wajib memakai helm keselamatan.'],
    ['Verba · sesuatu yang sangat dibutuhkan, lazim dalam tulisan','动词 · 常见于书面语，指不可缺少','必需的 + 名词','水是人体必需的。','Shuǐ shì réntǐ bìxū de.','Air sangat dibutuhkan tubuh.'],
    ['Sebelum tindakan pilih 必须 seperti 必须去. Ingat 需 pada 生活必需品, barang kebutuhan sehari-hari.','动作前常用必须，如必须去。记住生活必需品中的需表示需要。']],
  ['还是','或者',['Menghubungkan pilihan.','都可表示选择。'],
    ['Konjungsi · pertanyaan pilihan langsung atau tidak langsung, netral','连词 · 通用，用于选择问句或疑问内容','A + 还是 + B？','你喝茶还是咖啡？','Nǐ hē chá háishi kāfēi?','Kamu mau teh atau kopi?'],
    ['Konjungsi · menyebut alternatif, netral','连词 · 通用，列出可能的选项','A + 或者 + B','可以坐车或者走路。','Kěyǐ zuò chē huòzhě zǒulù.','Kita bisa naik kendaraan atau berjalan kaki.'],
    ['Jika pendengar diminta memilih, pikirkan 还是. Pertanyaan ya atau tidak yang memuat alternatif tetap dapat memakai 或者.','要求对方二选一时常用还是。包含选项的是非问句中也可以用或者。']],
  ['对','对于',['Memperkenalkan sasaran atau topik.','都能引出对象或话题。'],
    ['Preposisi · sasaran tindakan atau sikap, umum sehari-hari','介词 · 日常常用，引出行为或态度的对象','对 + 人 + 动词','她对我笑了。','Tā duì wǒ xiào le.','Dia tersenyum kepada saya.'],
    ['Preposisi · menyoroti topik, lebih lazim dalam tulisan','介词 · 常用于书面语，引出讨论的话题','对于 + 话题，主语 + 谓语','对于这个问题，我有不同的看法。','Duìyú zhège wèntí, wǒ yǒu bùtóng de kànfǎ.','Tentang persoalan ini, saya punya pandangan berbeda.'],
    ['Arah tindakan langsung seperti 对我笑 biasanya memakai 对. Untuk topik yang dibahas, 对 dan 对于 sering sama-sama cocok.','动作的直接朝向一般用对，如对我笑。引出话题时两者常可通用。']],
  ['通过','经过',['Keduanya dapat diterjemahkan sebagai melalui.','都可能译为 melalui。'],
    ['Preposisi atau verba · cara, saluran atau kelulusan, netral hingga resmi','介词或动词 · 通用或正式，侧重方式、渠道或通过考核','通过 + 方式 + 动词','我通过网络学中文。','Wǒ tōngguò wǎngluò xué Zhōngwén.','Saya belajar bahasa Mandarin melalui internet.'],
    ['Preposisi atau verba · tempat yang dilewati atau proses, netral','介词或动词 · 通用，侧重地点或过程','经过 + 地点 / 过程','我每天都经过这家店。','Wǒ měitiān dōu jīngguò zhè jiā diàn.','Saya melewati toko ini setiap hari.'],
    ['Ingat 通过考试 untuk lulus ujian. 经过考试 menekankan proses sesudah mengikuti ujian, tanpa memastikan kelulusan.','通过考试表示考过了。经过考试只强调经历这个过程，未说明是否合格。']]
];
function comparisonData(a,b){
  return pairs.find(p=>p[0]===a&&p[1]===b||p[1]===a&&p[0]===b);
}
function compare(w){
  const result=stack(),list=stack();
  const select=el('datalist','');
  const id='dt-compare-'+(++seq);select.id=id;
  const input=el('input','dt-search');input.setAttribute('list',id);
  input.setAttribute('aria-label',t('Kata pembanding','对比词'));
  input.placeholder=t('Ketik Hanzi pembanding','输入对比词');input.maxLength=64;
  const msg=muted('');msg.setAttribute('role','status');
  const form=el('form','dt-compare-form');
  const submit=btn(t('Bandingkan','对比'),()=>{},'dt-primary');submit.type='submit';
  form.append(input,submit,select);
  function renderPair(a,b){
    result.replaceChildren();msg.textContent='';
    const p=comparisonData(a,b);
    const itemA=find(a)||(w.hanzi===a?w:null),itemB=find(b)||(w.hanzi===b?w:null);
    if(a===b){msg.textContent=t('Pilih dua kata berbeda.','请选择两个不同的词。');return}
    if((!itemA||!itemB)&&!p){msg.textContent=t('Kata belum ada di kamus. Coba saran yang muncul.','词库中暂时没有这个词，请选择下方建议。');return}
    const halves=div('dt-columns');
    if(p)result.append(box(title(t('Persamaan','共同点')),el('p','',t(...p[2]))));
    for(const [han,item] of [[a,itemA],[b,itemB]]){
      const d=box(row(wordText(han,'dt-lg'),item?.pinyin,audio(han)));
      if(p){
        const details=p[han===p[0]?3:4];
        d.append(muted(t(details[0],details[1])),el('div','dt-formula',details[2]),sample({hanzi:details[3],pinyin:details[4],indonesia:details[5]},han));
      }else{
        d.append(tag(pos(item))||'',el('strong','',item.indonesia||t('Arti perlu diperiksa','释义待核对')));
        for(const u of meanings(item).slice(0,2))d.append(sample(u,han)||'');
      }
      if(item&&han!==w.hanzi)d.append(btn(t('Buka kata','查看词语'),()=>md().open(item)));
      halves.append(d);
    }
    result.append(halves);
    if(p)result.append(div('dt-tip',el('b','',t('Ingat','辨析提示')),el('p','',t(...p[5]))));
    else{
      const related=relations(itemA).find(r=>r.kata===b);
      if(related)result.append(muted(kindLabel(relationKind(related))+' · '+related.catatan));
      result.append(muted(t('Perbandingan ini memakai data masing-masing kata. Catatan pembeda khusus belum tersedia.','此处并列展示词典资料，暂无专项辨析。')));
    }
  }
  function suggest(){
    const q=input.value.trim().toLowerCase();
    select.replaceChildren();
    const items=q?vocab().filter(x=>x.hanzi!==w.hanzi&&(x.hanzi.includes(q)||x.traditional===q||x.pinyin?.toLowerCase().startsWith(q)||x.indonesia?.toLowerCase().includes(q))).slice(0,15):neighbors(w).slice(0,12).map(x=>x.word);
    for(const item of items){
      const opt=el('option','',item.indonesia||item.pinyin||'');opt.value=item.hanzi;select.append(opt);
    }
  }
  input.addEventListener('input',suggest);suggest();
  form.addEventListener('submit',e=>{e.preventDefault();renderPair(w.hanzi,input.value.trim())});
  const initial=pairs.find(p=>p[0]===w.hanzi||p[1]===w.hanzi);
  const second=initial?initial[initial[0]===w.hanzi?1:0]:neighbors(w).find(n=>!n.word._from)?.word.hanzi;
  if(second){input.value=second;renderPair(w.hanzi,second)}
  const presets=row(...pairs.map(([a,b])=>btn(a+' / '+b,()=>{input.value='';renderPair(a,b);result.scrollIntoView?.({block:'nearest'})},'dt-filter')));
  list.append(box(title(t('Bandingkan dengan ','与下列词语比较 · '),wordText(w.hanzi)),form,msg,more(t('10 pasangan pilihan','十组易混词'),[presets],!second)),result);
  return list;
}
let seq=0;

const guides={
  与:{
    type:['Konjungsi · yǔ · ragam tulis','连词 · yǔ · 书面语'],
    pattern:'A + 与 + B + 谓语',
    parts:[['A 与 B','subjek gabungan','并列主语'],['都','keduanya','总括范围'],['很甜','predikat sifat','形容词谓语']],
    note:['与 menyatukan dua unsur setara. Setelah subjek gabungan, 都 menegaskan sifat yang berlaku untuk keduanya.','与连接两个并列的成分。都放在并列主语之后，表示二者都具有这一特点。'],
    examples:[['苹果与香蕉都很甜。','Píngguǒ yǔ xiāngjiāo dōu hěn tián.','Apel dan pisang sama-sama manis.'],['理论与实践都很重要。','Lǐlùn yǔ shíjiàn dōu hěn zhòngyào.','Teori dan praktik sama-sama penting.']],
    wrong:'苹果都与香蕉很甜。',
    tip:['Cari dua unsur yang setara sebelum predikat. Pada soal rumpang, letakkan 都 sesudah keduanya. 与 pada 参与 dibaca yù.','先找两个并列成分，再把都放在它们后面。参与中的与读 yù。']
  },
  能力:{
    type:['Kata benda · nénglì · netral','名词 · nénglì · 通用'],
    pattern:'主语 + 有能力 + 动词短语',
    parts:[['他','subjek','主语'],['有能力','memiliki kemampuan','有这种本领'],['解决这个问题','tindakan yang mampu dilakukan','具体能做的事']],
    note:['能力 adalah nomina. 有 menyatakan kepemilikan, sedangkan frasa kerja sesudah 能力 menjelaskan tindakan yang dapat dilakukan.','能力是名词，前面用有表示具备。后面用动词短语说明具体能做的事。'],
    examples:[['他有能力解决这个问题。','Tā yǒu nénglì jiějué zhège wèntí.','Dia memiliki kemampuan untuk menyelesaikan masalah ini.'],['她有能力管理团队。','Tā yǒu nénglì guǎnlǐ tuánduì.','Dia mampu mengelola tim.']],
    wrong:'他能力解决这个问题。',
    tip:['Dalam soal susun kata, pasangkan 有 dengan 能力. Sebagai kata kerja modal, 能 bisa langsung mendahului 解决.','组句时把有和能力放在一起。能是能愿动词，可直接说能解决。']
  }
};
function guide(w,g){
  const [a,b]=g.examples;
  const toSample=([hanzi,pinyin,indonesia])=>sample({hanzi,pinyin,indonesia},w.hanzi);
  return box(row(tag(t(...g.type))),div('dt-formula',g.pattern),el('p','',t(...g.note)),row(...g.parts.map(([s,id,zh])=>div('dt-part',wordText(s),el('small','',t(id,zh))))),toSample(a),
    more(t('Lihat contoh lain','更多例句'),[toSample(b)]),
    div('dt-tip',el('b','',t('Perbaiki urutan','辨误')),div('dt-wrong','× '+g.wrong),div('dt-good','✓ '+a[0]),muted(t(...g.tip))));
}
const idAffix=[
 ['kerja','词根 · 工作','Saya pulang kerja.','我下班了。'],
 ['bekerja','ber- 在 kerja 前变为 be-，表示从事工作','Saya bekerja di pabrik.','我在工厂工作。'],
 ['pekerja','pe- 指从事工作的人','Pekerja itu memakai helm.','那名工人戴着安全帽。'],
 ['pekerjaan','pe-…-an 构成名词，指工作或职业','Saya mencari pekerjaan baru.','我在找新工作。'],
 ['mengerjakan','meN-…-kan 构成及物动词，后接任务。kerja 的 k 脱落','Saya mengerjakan tugas.','我在做作业。'],
 ['dikerjakan','di-…-kan 构成被动式，任务放在句首','Tugas itu dikerjakan oleh Rina.','那份作业是丽娜做的。'],
 ['kerja sama','名词短语，分开写。近义词是 kolaborasi','Kerja sama ini sangat penting.','这次合作非常重要。'],
 ['kemampuan','ke-…-an 构成抽象名词，词根为 mampu（能）','Dia punya kemampuan bahasa yang baik.','他的语言能力很好。'],
 ['terbuka','ter- 可以表示状态，词根为 buka（开）','Pintunya terbuka.','门开着。'],
 ['mengisi','meN- 接以元音开头的 isi 时变为 meng-。isi 的 i 属于词根','Saya mengisi formulir.','我在填表。'],
 ['mengunjungi','meN-…-i 构成及物动词，直接接拜访的对象','Kami mengunjungi pabrik.','我们参观了工厂。']
];
function indonesianGuide(w){
  const sections={
    能力:['mampu + kata kerja','mampu 是形容词，可以直接接动词。kemampuan 是名词，可接 untuk 和动作。','Dia mampu bekerja sendiri.','他能独立工作。','Dia kemampuan bekerja sendiri.'],
    与:['A + dan + B','dan 连接并列的词组。dengan 通常表示“和某人一起”或“使用某工具”。','Apel dan pisang sama-sama manis.','苹果与香蕉都很甜。','Apel sama-sama dan pisang manis.'],
    工作:['bekerja di + tempat','地点介词 di 和地点名词分开写，被动前缀 di- 则与动词连写。','Saya bekerja di sini.','我在这里工作。','Saya bekerja disini.']
  };
  const data=sections[w.hanzi];
  const wrap=stack();
  if(data)wrap.append(box(title(t('Tata bahasa Indonesia','印尼语用法')),div('dt-formula',data[0]),muted(data[1]),div('dt-wrong','× '+data[4]),row(el('b','dt-good','✓ '+data[2]),audio(data[2],true)),muted(data[3])));
  wrap.append(box(title('印尼语词根与词缀'),muted('以 kerja 为例。先找词根，再观察词缀是否表示人、动作、事物或被动。'),page(idAffix.map(([base,note,id,zh])=>()=>div('dt-sense',el('b','',base),muted(note),row(id,audio(id,true)),muted(zh))),4,'dt-columns'),
    more('口语与规范表达',[
      muted('您可以在正式场合说 Saya tidak bekerja hari ini.。熟人之间也常说 Aku nggak kerja hari ini.。nggak 是非正式口语，正式写作宜用 tidak。'),
      row('Kamu kerja di mana?',audio('Kamu kerja di mana?',true)),muted('你在哪里工作？'),
      row('Aku kerja di kantor.',audio('Aku kerja di kantor.',true)),muted('我在办公室工作。'),
      muted('pekerjaan 和 profesi 都可指工作。profesi 侧重职业或专业身份。bekerja 与 menganggur 在就业语境中意思相反。')
    ])));
  return wrap;
}
function grammar(w){
  const list=stack(),audit=window.TSINGSHAN_GRAMMAR_AUDIT||{};
  if(chinese()&&learnId())list.append(indonesianGuide(w));
  if(guides[w.hanzi])list.append(guide(w,guides[w.hanzi]));
  const all=[...(window.TSINGSHAN_GRAMMAR_DATA?.patterns||[]),...(window.TSINGSHAN_GRAMMAR_PDF_DATA?.patterns||[]),...(audit.patterns||[])];
  const matched=all.map(p=>({p,ex:(audit.examples?.[p.id]||p.examples||[]).filter(x=>x.hanzi?.includes(w.hanzi))})).filter(x=>x.ex.length);
  if(matched.length){
    list.append(title(t('Pola yang memuat ','含以下词语的语法例句 · '),wordText(w.hanzi)));
    list.append(page(matched.map(({p,ex})=>()=>box(row(tag(p.level),el('b','',chinese()?p.title.split(' · ')[0]:p.title)),div('dt-formula',p.pattern),!chinese()&&muted(p.usage),...ex.map(x=>div('dt-sense',sample(x,w.hanzi),!chinese()&&muted(audit.notes?.[x.hanzi]||x.explanation||''))),!chinese()&&p.tip&&muted(p.tip))),3,'dt-stack'));
  } else if(!guides[w.hanzi]){
    list.append(box(title(t('Susunan kata dalam kalimat','词语在句中的位置')),muted(t('Belum ada pola khusus yang ditinjau. Perhatikan kata sebelum dan sesudah bagian yang disorot.','专项语法说明待核对。请观察高亮词前后的成分。')),
      ...meanings(w).filter(u=>u.hanzi).map(u=>div('dt-sense',row(tag(speechClass(u.jenis)),u.makna),sample(u,w.hanzi)))));
  }
  if(md().go)list.append(row(btn(t('Pelajari tata bahasa HSK','学习 HSK 语法'),()=>md().go('grammar'))));
  return list;
}
const structures={
  '⿰':['Kiri dan kanan','左右结构'],'⿱':['Atas dan bawah','上下结构'],'⿲':['Kiri, tengah, kanan','左中右结构'],'⿳':['Atas, tengah, bawah','上中下结构'],'⿴':['Mengelilingi penuh','全包围结构'],'⿵':['Terbuka di bawah','上三包围结构'],'⿶':['Terbuka di atas','下三包围结构'],'⿷':['Terbuka di kanan','左三包围结构'],'⿸':['Mengapit dari kiri atas','左上包围结构'],'⿹':['Mengapit dari kanan atas','右上包围结构'],'⿺':['Mengapit dari kiri bawah','左下包围结构'],'⿻':['Tumpang tindih','镶嵌结构']
};
function writerPanel(zi) {
  const board=div('dt-board',wordText(zi)),output=muted('');
  const panel=div('dt-writer',board);
  if(!window.HanziWriter?.create){panel.append(muted(t('Animasi belum termuat.','笔顺动画未加载。')));return panel}
  let writer=null;
  const animate=btn(t('Urutan goresan','播放笔顺'),()=>{
    if(writer){writer.animateCharacter();return}
    board.replaceChildren();
    const fail=()=>{board.replaceChildren(wordText(zi));writer=null;animate.disabled=false;output.textContent=t('Data goresan belum tersedia.','暂无笔顺数据。')};
    output.textContent=t('Memuat…','加载中…');animate.disabled=true;
    try{
      const instance=window.HanziWriter.create(board,zi,{
        width:148,height:148,padding:8,strokeColor:'#075a43',outlineColor:'#c9ddd4',showCharacter:false,
        onLoadCharDataSuccess:()=>{output.textContent='';animate.disabled=false;queueMicrotask(()=>writer?.animateCharacter())},onLoadCharDataError:fail
      });
      writer=instance;
    }catch{fail()}
  },'dt-filter');
  panel.append(animate,output);return panel;
}
function hanzi(w) {
  const list=stack();
  const known=[...new Set([...w.hanzi].filter(c=>/\p{Script=Han}/u.test(c)))];
  for(const zi of known){
    const c=charInfo(zi),entry=find(zi),raw=text(c.parts);
    const layout=structures[raw[0]],pieces=[...raw].filter(x=>/\p{Script=Han}/u.test(x));
    const info=stack(row(wordText(zi,'dt-lg'),audio(zi),text(c.pinyin||entry?.pinyin)));
    const fields=el('dl','dt-data');
    for(const [label,value] of [
      [t('Tradisional','繁体'),c.traditional||entry?.traditional],
      [t('Radikal','部首'),c.radical],
      [t('Goresan','笔画'),c.strokes],
      [t('Struktur','结构'),layout&&t(...layout)],
      [t('Komponen','部件'),raw&&!raw.includes('？')&&!raw.includes('?')?raw:null]
    ])if(value)fields.append(el('dt','',label),el('dd','',text(value)));
    info.append(fields);
    if(!fields.childElementCount)info.append(muted(t('Rincian karakter belum diverifikasi.','汉字资料待核对。')));
    const comp=[...new Set(pieces.filter(x=>x!==zi&&find(x)))];
    if(comp.length)info.append(row(...comp.map(x=>btn(x,()=>md().open(find(x),'hanzi')))));
    const section=box(div('dt-character',writerPanel(zi),info));
    const others=overlapping(w,zi,100);
    if(others.length)section.append(more(t('Kata lain dengan ','含这个字的词 · ')+zi,[page(others.map(n=>()=>card(n,zi)),6)]));
    list.append(section);
  }
  list.append(muted(t('Latihan bentuk, bukan asal-usul aksara. Tutup contoh, tulis tiap komponen dari ingatan, lalu bandingkan letak dan jumlah goresannya.','字形记忆法，不代表字源。遮住范字，默写部件，再核对位置和笔画数。')));
  return list;
}
function render(host,w,tab='word'){
  if(!host||!w?.hanzi)return;
  const wrapper=div('dt-view dt-stack'),tabs=el('nav','dt-tabs'),panel=div('dt-stack dt-panel');
  tabs.setAttribute('aria-label',t('Detail kosakata','词汇详情'));
  const panels={
    word:['Kata','词语',()=>wordView(w,show)],
    hanzi:['Hanzi','汉字',()=>hanzi(w)],
    grammar:['Tata bahasa','语法',()=>grammar(w)],
    examples:['Contoh kalimat','例句',()=>examplesView(w)],
    collocations:['Kolokasi','搭配',()=>examplesView(w,true)],
    graph:['Analisis kata','词汇分析',()=>{const slot=div('dt-slot');panel.append(slot);graph(slot,w);const n=neighbors(w);panel.append(blocks(n,w.hanzi,5));return null}],
    compare:['Perbandingan kata','词语辨析',()=>compare(w)]
  };
  const buttonMap={};
  function show(name,initial=false){
    if(!Object.hasOwn(panels,name))name='word';md().rememberTab?.(name);
    for(const [key,b] of Object.entries(buttonMap))b.setAttribute('aria-pressed',String(key===name));
    panel.replaceChildren();
    const view=panels[name][2]();if(view)panel.append(view);
    const b=buttonMap[name];
    if(!initial){
      if(tabs.getBoundingClientRect().top<0||tabs.getBoundingClientRect().top>window.innerHeight/2)tabs.scrollIntoView({block:'start'});
      else if(panel.getBoundingClientRect().top<0)tabs.scrollIntoView({block:'start'});
    }
    tabs.scrollLeft=Math.max(0,b.offsetLeft-(tabs.clientWidth-b.offsetWidth)/2);
  }
  for(const [key,[id,zh]] of Object.entries(panels)){
    const b=btn(t(id,zh),()=>show(key),'dt-tab');
    buttonMap[key]=b;tabs.append(b);
  }
  const bar=div('dt-bar',btn('← '+t('Kembali','返回'),()=>md().back()),row(tag(levelText(w)),tag(standard(w))));
  const tools=row(audio(w.hanzi),w.indonesia&&audio(w.indonesia,true),md().copy&&icon('copy',t('Salin kata','复制词语'),()=>md().copy(w.hanzi)));
  const tr=traditional(w);
  const zh=div('dt-main-zh',wordText(w.hanzi,'dt-heading'),w.pinyin&&el('span','dt-reading',w.pinyin));
  const id=el('strong','dt-meaning',w.indonesia||t('Arti belum diverifikasi','释义待核对'));
  const main=stack(...(learnId()?[id,zh]:[zh,id]),row(tr&&muted(t('Tradisional','繁体')+' · '+tr),tag(pos(w))));
  const actions=row();
  if(md().practice)actions.append(btn(w.review?t('Pelajari dengan kartu','用单词卡学习'):t('Pelajari kata ini','练习这个词'),()=>md().practice({mode:w.review?'flash':'game',words:[w]}),'dt-primary'));
  if(window.Personal?.save)for(const [kind,id,cn] of [['favorite','☆ Favorit','☆ 收藏'],['note','＋ Catatan','＋ 笔记'],['flash','＋ Kartu hafalan','＋ 单词卡']]){
    actions.append(btn(t(id,cn),()=>window.Personal.save(w,kind)));
  }
  const head=div('dt-head dt-stack',bar,div('dt-bar',main,tools),actions);
  if(w.review||!w.indonesia)head.append(muted(t('Entri ini masih memerlukan pemeriksaan bahasa.','本词条仍需语言校对。')));
  wrapper.append(head,tabs,panel);
  host.replaceChildren(wrapper);
  const aliases={analysis:'graph',comparison:'compare',collocation:'collocations',example:'examples'};
  show(aliases[tab]||tab,true);
}
window.Detail={render,graph,neighbors,comparisonData};
})();
