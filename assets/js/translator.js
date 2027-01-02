/* Translator is a separate view. All drafts stay in the current tab's memory. */
(function(root){
'use strict';
const el=(tag,cls,...kids)=>{
 const n=document.createElement(tag);
 n.className=cls;
 for(const k of kids.flat())if(k!=null&&k!==false)n.append(k);
 return n;
};
const box=(cls,...kids)=>el('div',cls,...kids);
const label=(s,cls='tr-muted')=>el('span',cls,s);
const t=(a,b)=>root.MD.t(a,b);
const size=s=>Array.from(s).length;
const button=(s,fn,cls='tr-button',title)=>{
 const b=el('button',cls,s);
 b.type='button';b.onclick=fn;
 if(title){b.title=title;b.setAttribute('aria-label',title)}
 return b;
};
const svg={
 swap:'M3 8h17l-5-5M21 16H4l5 5',listen:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 copy:'M8 8h12v13H8zM5 16H3V3h12v2',arrow:'M4 12h16m-6-6 6 6-6 6',
 close:'M6 6l12 12M6 18 18 6',star:'M12 3l3 6 6 1-4.5 4.5 1 6L12 18l-5.5 2.5 1-6L3 10l6-1z',
 save:'M6 3h12v18l-6-4-6 4z',cards:'M3 7h15v14H3zM7 3h14v13',shield:'M12 2l8 3v6q0 6-8 11-8-5-8-11V5zM8 11l3 3 5-5',
 down:'M6 9l6 6 6-6',pencil:'M3 21l2-6L17 3q2-2 4 0 2 2 0 4L9 19zM15 5l4 4',check:'M4 12l5 5L20 6'
};
function icon(name){
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','tr-icon');s.setAttribute('aria-hidden','true');
 p.setAttribute('d',svg[name]);s.append(p);return s;
}
const mini=(name,text,fn)=>button(icon(name),fn,'tr-icon-button',text);
let core,gateway,ctrl,speechId=0,screen=null,wordDialog,session='',state;
function blank(){
 return {text:'',direction:MD.direction(),mode:'sentence',script:'Hans',tab:0,pinyin:true,selection:null,result:null,page:0,prior:null};
}
function stop(){
 ctrl?.abort();ctrl=null;screen=null;
 wordDialog?.close();speechId++;root.speechSynthesis?.cancel();
}
function erase(){
 stop();state=null;gateway?.clear();
}
root.addEventListener('pagehide',e=>{
 const host=screen;erase();
 if(host&&e.persisted){
  host.replaceChildren();
  root.addEventListener('pageshow',()=>{if(host.isConnected&&document.body.dataset.screen==='translate')render(host)},{once:true});
 }
});
root.addEventListener('personalchange',()=>{
 const uid=root.TsingshanAuth?.current?.()?.uid||'';
 if(session!==uid){
  session=uid;const view=screen;erase();if(view&&view.isConnected)render(view);
 }
});
async function speak(text){
 if(!text)return;
 const ss=root.speechSynthesis,seq=++speechId;
 const missing=()=>MD.toast(t('Suara Mandarin belum tersedia di perangkat ini.','设备上未找到普通话语音。'));
 if(!ss||!root.SpeechSynthesisUtterance)return missing();
 ss.cancel();
 if(!ss.getVoices().length)await new Promise(done=>setTimeout(done,600));
 if(seq!==speechId)return;
 const voices=ss.getVoices().filter(v=>/^zh[-_](Hans[-_])?CN$/i.test(v.lang)),v=voices.find(a=>a.localService)||voices[0];
 if(!v)return missing();
 if(!v.localService&&!confirm(t('Suara ini memakai jaringan dan dapat mengirim teks ke layanan suara perangkat. Lanjutkan?','此语音需要网络，可能向设备语音服务发送文本。继续？')))return;
 const utterance=new SpeechSynthesisUtterance(text);utterance.voice=v;utterance.lang=v.lang;utterance.rate=.88;
 utterance.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))missing()};
 ss.speak(utterance);
}
const sound=z=>mini('listen',t('Dengarkan ','朗读 ')+z.slice(0,32),()=>speak(z));
const copy=s=>mini('copy',t('Salin','复制'),()=>MD.copy(s));
function ruby(token){
 const r=el('ruby','tr-ruby');r.lang='zh';
 const a=[...token.text],sy=token.syllables||[];
 if(sy.length===a.length&&sy.length){
  a.forEach((h,i)=>r.append(h,el('rt','',sy[i])));
 }else{r.append(token.text,el('rt','',token.pinyin||''))}
 return r;
}
const gloss=x=>x.meanings?.find(m=>m.selected)?.idText||[...new Set((x.meanings||[]).map(m=>m.idText))].slice(0,3).join(' · ');
const localized=x=>state.script==='Hant'?(x.traditional||x.text):(x.hanzi||x.text);
function example(z,p,id){
 const node=box('tr-example',box('tr-flex',el('strong','tr-hanzi',z),sound(z)),label(p,'tr-py'),el('p','',id));
 return node;
}
function showWord(x){
 wordDialog?.close();
 const h=x.hanzi||x.text,base=MD.byId(x.wordId)||MD.find(h);
 const d=el('dialog','tr tr-dialog'+(state.pinyin?'':' tr-off')),title=el('h2','',localized(x));
 title.id='tr-detail';d.setAttribute('aria-labelledby',title.id);
 wordDialog=d;
 d.append(box('tr-between',box('tr-flex',title,sound(h),copy(h)),mini('close',t('Tutup','关闭'),()=>d.close())));
 const info=box('tr-flex',label(x.pinyin,'tr-py'),x.wordType&&label(x.wordType,'tr-tag'));
 if(x.meanings.length>1&&!x.meanings.some(m=>m.selected))info.append(label(t('Pilih arti sesuai konteks','请按语境选择词义'),'tr-tag'));
 if(x.important)info.append(label(t('Kata penting','关键词'),'tr-tag'));
 if(x.hskLevel&&x.hskVersion)info.append(label('HSK '+x.hskVersion+' · '+x.hskLevel));
 else if(base)info.append(label(t('Daftar asli · ','原词表 · ')+base.levels.join(' / ')));
 d.append(info);
 if(x.verificationStatus==='ai_suggestion')d.append(label(t('Usulan AI · perlu dicek','AI 建议 · 待核对')));
 if(x.abbreviation)d.append(box('tr-note',x.abbreviation.full,label(x.abbreviation.pinyin,'tr-py'),x.abbreviation.idText));
 for(const c of x.components||[])d.append(box('tr-line',c.hanzi,label(c.pinyin,'tr-py'),c.idText));
 const meanings=[...x.meanings].sort((a,b)=>Number(b.selected)-Number(a.selected));
 if(meanings.length){
  const actions=box('tr-flex');
  function save(k,m){
   if(!m&&base)return Personal.save(base,k);
   Personal.saveReading({hanzi:h,pinyin:m?.pinyin||x.pinyin||'',indonesia:m?.idText||gloss(x)},k);
  }
  const saveSense=meanings.length>1&&meanings[0].selected?meanings[0]:null;
  for(const [kind,img,text] of [['note','save',t('Simpan','保存')],['favorite','star',t('Favorit','收藏')],['flash','cards',t('Kartu hafalan','单词卡')]]){
   actions.append(button([icon(img),text],()=>{d.close();save(kind,saveSense)}));
  }
  d.append(actions);
 }else d.append(label(t('Makna belum dapat dipastikan. Periksa karakter pada tab Hanzi.','词义待确认，请查看汉字。')));
 for(const [i,m] of meanings.entries()){
  const row=box('tr-meaning');
  if(m.selected&&meanings.length>1)row.append(label(t('Makna dalam konteks','语境义'),'tr-tag'));
  row.append(el('h3','',(i+1)+'. '+m.idText),box('tr-flex',label(m.wordType||x.wordType),label(m.pinyin||x.pinyin,'tr-py')));
  for(const ex of x.examples.filter(e=>e.sense===m.id))row.append(example(ex.zh,ex.pinyin,ex.idText));
  if(meanings.length>1)row.append(button(t('Simpan makna ini','保存此义'),()=>{d.close();Personal.saveReading({hanzi:h,pinyin:m.pinyin||x.pinyin,indonesia:m.idText},'note')},'tr-quiet'));
  d.append(row);
 }
 for(const r of base?.related||[]){
  const details=el('details','tr-rel',el('summary','',r.jenis+' · '+r.kata+' ',label(r.kataPinyin,'tr-py')),el('p','',r.catatan),example(r.hanzi,r.pinyin,r.indonesia));
  d.append(details);
 }
 if(base)d.append(button([t('Buka entri kamus','查看词典'),icon('arrow')],()=>{d.close();MD.open(base)}));
 d.onclose=()=>{d.remove();if(wordDialog===d)wordDialog=null};
 d.onclick=e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()};
 document.body.append(d);d.showModal();
}
function phrase(tokens){
 const b=box('tr-phrase');
 for(const x of tokens){
  if(!/\p{Script=Han}/u.test(x.text)){b.append(x.text);continue}
  const btn=button(ruby({...x,text:localized(x)}),()=>showWord(x),'tr-token'+(x.important?' tr-key':''));
  btn.setAttribute('aria-label',x.text+' '+(x.pinyin||'')+' '+gloss(x)+(x.important?t(' · Kata penting',' · 关键词'):''));
  b.append(btn);
 }
 return b;
}
function group(opts,value,fn,name){
 const b=box('tr-group');b.setAttribute('role','group');b.setAttribute('aria-label',name);
 for(const [v,k] of opts){
  const choice=button(k,()=>{
   for(const c of b.children)c.setAttribute('aria-pressed',String(c===choice));
   fn(v);
  },'tr-choice');
  choice.setAttribute('aria-pressed',String(value===v));b.append(choice);
 }
 return b;
}
function illustrate(r,item){
 const err=el('mark','tr-error');
 const panel=box('tr-fix',label(item.ai?t('Saran AI · periksa','AI 建议 · 待核对'):item.severity==='error'?t('Kesalahan','错误'):t('Saran gaya','建议'),'tr-tag'),el('p','',item.reason));
 err.textContent=item.original||t('Sisipkan','插入');
 panel.prepend(box('tr-flex',err,'→',el('strong','tr-hanzi',item.replacement||t('Hapus','删除'))));
 return panel;
}
function render(host,index){
 if(!core){core=TranslationAnalysis.create(index,MD.chars);gateway=TranslationAnalysis.gateway()}
 const lang=core.lang;
 stop();screen=host;
 if(!state)state=blank();
 const st=state,rev=st.direction==='id-zh',inLang=rev?'Indonesia':'中文',outLang=rev?'中文':'Indonesia';
 const rootEl=box('tr tr-main'),tabs=box('tr-tabs'),panel=box('tr-output'),top=box('tr-editor');
 const input=el('textarea','tr-input'),count=label('','tr-count'),message=el('p','tr-message'),tools=box('tr-between tr-tools');
 const run=button([t('Terjemahkan','翻译'),icon('arrow')],()=>analyze(),'tr-primary');
 function say(s){message.textContent=s}
 function clearResult(){
  ctrl?.abort();ctrl=null;root.speechSynthesis?.cancel();speechId++;
  st.page=0;st.result=null;st.selection=null;panel.replaceChildren();tabs.hidden=true;say('');
 }
 function repaint(){render(host)}
 function update(){
  const n=size(input.value);count.textContent=n.toLocaleString('id-ID')+t(' karakter',' 字');
  const selected=input.selectionStart!==input.selectionEnd;
  run.replaceChildren(selected?t('Terjemahkan pilihan','翻译选段'):t('Terjemahkan','翻译'),icon('arrow'));
  if(selected)count.textContent=size(input.value.slice(input.selectionStart,input.selectionEnd))+t(' dipilih',' 字已选');
  run.disabled=!input.value.trim();clear.disabled=!input.value;
 }
 function analyze(noSelection=false){
  const a=noSelection?0:input.selectionStart,b=noSelection?0:input.selectionEnd,selected=b>a;
  const text=selected?input.value.slice(a,b):input.value;
  if(!text.trim())return say(t('Ketik atau pilih teks terlebih dahulu.','请输入或选择文本。'));
  if(size(text)>30000)return say(t('Pilih bagian yang lebih pendek, hingga 30.000 karakter.','请选取不超过三万字的片段。'));
  if(selected&&globalThis.Intl?.Segmenter){
   const segments=new Intl.Segmenter('zh').segment(input.value);
   if(segments.containing(a)?.index!==a||b<input.value.length&&segments.containing(b)?.index!==b)return say(t('Pilih karakter yang utuh.','请选择完整的字符。'));
  }
  clearResult();st.selection=selected?[a,b]:null;st.text=input.value;st.tab=0;
  const saved=st.selection;
  try{
   st.result=core.analyze(text,st);
   if(saved)st.result.selection=saved;
   draw();
  }catch{say(t('Teks belum bisa diproses. Periksa karakter dan coba kembali.','无法分析，请检查文本。'))}
 }
 function changeText(text,auto=true){
  clearResult();st.text=input.value=text;input.setSelectionRange(text.length,text.length);update();if(auto)analyze(true);
 }
 function switchDirection(){
  const next=st.result?.translation;
  const old=st.text;
  clearResult();st.text=next||st.prior||st.text;st.prior=old;st.direction=rev?'zh-id':'id-zh';repaint();
 }
 const clear=mini('close',t('Kosongkan teks','清空'),()=>{st.prior=null;changeText('',false);input.focus()});
 const direction=box('tr-dir',label(inLang),mini('swap',t('Tukar bahasa','交换语言'),switchDirection),label(outLang));
 const mode=group([['word',t('Kata','词语')],['sentence',t('Kalimat','句子')],['paragraph',t('Paragraf','段落')]],st.mode,v=>{st.mode=v;if(st.result){
  const r=st.result;
  if(r.rows.some(row=>row.segments||row.via&&row.via!=='local')||ctrl){r.mode=v;draw()}
  else analyze()
 }},t('Mode penerjemahan','翻译模式'));
 const script=group([['Hans','简体'],['Hant','繁體']],st.script,v=>{
  st.script=v;if(st.result){st.result.script=v;core.finalize(st.result);draw()}
 },t('Aksara Mandarin','中文字体'));
 const py=el('input','');py.type='checkbox';py.checked=st.pinyin;
 const pyWrap=el('label','tr-pinyin',py,'Pinyin');
 py.onchange=()=>{st.pinyin=py.checked;rootEl.classList.toggle('tr-off',!py.checked)};
 py.onchange();
 input.value=st.text;input.rows=3;input.autocomplete='off';input.spellcheck=false;
 input.placeholder=rev?'Ketik atau tempel teks bahasa Indonesia…':'Ketik atau tempel teks Mandarin…';
 if(t(true,false)===false)input.placeholder=rev?'输入或粘贴印尼语…':'输入或粘贴中文…';
 input.setAttribute('aria-label',t('Teks sumber','原文')+' · '+inLang);
 if(st.selection)input.setSelectionRange(...st.selection);
 input.oninput=()=>{st.text=input.value;st.prior=null;clearResult();update()};
 input.onselect=update;input.onclick=update;input.onkeyup=update;
 input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();analyze()}};
 message.setAttribute('role','status');
 const samples=rev?[['Kereta cepat','Di mana stasiun kereta cepat?'],['Penggemar','Saya penggemar beratnya.'],['Di kantor','Hari ini kita akan mengadakan rapat.']]:
 [['高铁','我们坐高铁去上海。'],['粉丝','她是我的粉丝。这碗粉丝很好吃。'],[t('Cek tata bahasa','检查语法'),'我吃饭让后洗澡。']];
 const shortcuts=box('tr-flex tr-samples',label(t('Coba','试一试')),...samples.map(([title,text])=>button(title,()=>{changeText(text);if(text.includes('让后'))showTab(3)},'tr-chip')));
 if(st.prior)shortcuts.append(button(t('Pulihkan draf','还原草稿'),()=>{const old=st.prior;switchDirection();state.text=old;render(host)},'tr-chip'));
 const heading=box('tr-between',box('tr-heading',el('h1','',t('Penerjemah','翻译')),label(t('翻译','Mandarin · Indonesia'),'tr-eyebrow')),mode);
 top.append(box('tr-between tr-lang',direction,box('tr-flex',script,pyWrap)),box('tr-field',input,clear));
 tools.append(count,run);top.append(tools);rootEl.append(heading,top,shortcuts,message,tabs,panel);
 tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',t('Analisis teks','文本分析'));tabs.hidden=true;
 panel.id='tr-results';panel.setAttribute('role','tabpanel');
 for(const [i,name] of [t('Terjemahan','翻译'),t('Kosakata','词语'),t('Hanzi','汉字'),t('Tata Bahasa','语法')].entries()){
  const b=button(name,()=>showTab(i),'tr-tab');b.id='tr-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);
  b.onkeydown=e=>{
   const next=({ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3})[e.key];
   if(next!=null){e.preventDefault();showTab(next);tabs.children[next].focus()}
  };
  tabs.append(b);
 }
 function showTab(i){
  if(!st.result)return;st.tab=i;st.page=0;draw();
 }
 function listPage(list,fn,target,n=12){
  const pages=Math.ceil(list.length/n);
  if(!pages)return;
  st.page=Math.min(st.page,pages-1);
  target.append(...list.slice(st.page*n,st.page*n+n).map((x,i)=>fn(x,st.page*n+i)));
  if(pages>1){
   const move=v=>{st.page=v;draw();tabs.scrollIntoView({block:'start'})};
   const back=button('← '+t('Kembali','上一页'),()=>move(st.page-1)),next=button(t('Lanjut','下一页')+' →',()=>move(st.page+1));
   back.disabled=!st.page;next.disabled=st.page===pages-1;
   panel.append(box('tr-between tr-pager',back,label((st.page+1)+' / '+pages),next));
  }
 }
 function draw(){
  const r=st.result;
  if(!r)return;
  tabs.hidden=false;panel.replaceChildren();
  [...tabs.children].forEach((b,i)=>{b.tabIndex=i===st.tab?0:-1;b.setAttribute('aria-selected',String(i===st.tab))});
  panel.setAttribute('aria-labelledby','tr-tab-'+st.tab);
  if(r.selection)panel.append(box('tr-between tr-line',label(t('Bagian yang dipilih','选段')),button(t('Analisis semua','分析全文'),()=>analyze(true),'tr-quiet')));
  if(st.tab===0)translation(r);
  if(st.tab===1)vocabulary(r);
  if(st.tab===2)characters(r);
  if(st.tab===3)syntax(r);
 }
 function translation(r){
  const remote=r.rows.some(x=>x.via&&x.via!=='local');
  const summary=box('tr-between',label(r.complete?outLang:t('Analisis lokal','本地分析'),'tr-overline'),label(remote?t('Hasil mesin · perlu dicek','机器翻译 · 待核对'):t('Kamus lokal','本地词典'),'tr-tag'));
  if(r.complete)summary.append(box('tr-flex',copy(r.translation),rev&&sound(r.translation)));
  panel.append(summary);
  if(r.corrections.length)panel.append(button([icon('pencil'),r.corrections.length+t(' catatan tata bahasa · Periksa',' 条修改建议')],()=>showTab(3),'tr-alert'));
  if(!r.complete)panel.append(box('tr-warning',t('Sebagian teks belum memiliki padanan di kamus. Kata yang dikenali tetap bisa dipelajari.','部分文本暂无本地翻译，可查看已识别的词语。')));
  if(r.complete&&r.rows.length>1&&r.mode==='paragraph')panel.append(el('p','tr-whole',r.translation));
  if(r.rows.length>1)panel.append(el('h3','',t('Per kalimat','逐句解析')+' · '+r.rows.length));
  if(r.mode==='word'&&r.rows.length===1){
   const words=r.tokens.filter(x=>x.meanings?.length);
   if(words.length===1){
    const x=words[0];
    panel.append(box('tr-flex',label(x.wordType,'tr-tag'),x.abbreviation&&label(x.abbreviation.full,'tr-tag'),x.meanings.length>1&&label(x.meanings.length+t(' makna',' 个词义'))));
    const first=x.meanings.find(m=>m.selected)||x.meanings[0],ex=x.examples.find(e=>e.sense===first.id);
    if(ex)panel.append(example(ex.zh,ex.pinyin,ex.idText));
   }
  }
  const body=box('tr-rows');panel.append(body);
  listPage(r.rows,(row,i)=>{
   const parts=box('tr-line');
   if(row.chinese)parts.append(box('tr-between',phrase(row.tokens),sound(row.chinese)));
   if(row.indo)parts.append(el('p','tr-id',row.indo));
   if(!row.translation&&row.source.trim()){
    if(row.partial)parts.append(box('tr-note',label(t('Hasil sementara · perlu dicek','部分结果 · 待核对')),el('p','',row.partial)));
    else parts.append(label(t('Belum diterjemahkan','尚未翻译')));
   }
   if(r.rows.length===1)return parts;
   const detail=el('details','tr-part',el('summary','',label(String(i+1),'tr-num'),label(row.source,'tr-source')),parts);
   detail.open=r.mode==='sentence'||i===st.page*12;return detail;
  },body);
  if(r.corrections.some(c=>!c.ai&&c.severity==='error')&&!rev)panel.append(label(t('Arti mengikuti kalimat yang telah diperbaiki.','译文采用修改后的意思。')));
  if(r.tokens.length)panel.append(label(t('Ketuk kata Mandarin untuk melihat arti dan contoh.','点击词语查看释义和例句。')));
  if(!r.complete)offer(r);
 }
 function vocabulary(r){
  const grid=box('tr-vocab'),items=r.tokens.filter(x=>/\p{Script=Han}/u.test(x.text));
  if(!items.length&&rev)items.push(...lang.sourceTokens(r.text).filter(x=>x.hanzi).map(x=>({...x,text:x.hanzi})));
  if(!items.length){panel.append(label(t('Belum ada kata yang dikenali.','暂无已识别的词语。')));return}
  panel.append(grid);
  listPage(items,x=>button([box('tr-between',ruby({...x,text:localized(x)}),label(x.wordType||t('Periksa','待核对'))),label(gloss(x)||t('Makna belum pasti','词义不确定'),'tr-def'),x.abbreviation&&label(x.abbreviation.full,'tr-tag')],()=>showWord(x),'tr-tile'),grid);
 }
 function characters(r){
  const items=[...new Set([...lang.convert(r.chinese,'Hans')].filter(c=>/\p{Script=Han}/u.test(c)))];
  if(!items.length){panel.append(label(t('Belum ada Hanzi untuk ditampilkan.','暂无汉字。')));return}
  const grid=box('tr-vocab');panel.append(grid);
  listPage(items,h=>{
   const d=MD.chars[h],w=MD.find(h);
   const card=box('tr-tile',box('tr-between',el('strong','tr-hanzi',h+(d?.traditional&&d.traditional!==h?' · '+d.traditional:'')),sound(h)),label(d?.pinyin||'','tr-py'));
   if(d)card.append(label(t('Radikal ','部首 ')+(d.radical||d.kangxi||'—')+' · '+d.strokes+t(' goresan',' 画')+(d.parts?' · '+d.parts:'')));
   if(w)card.append(button(t('Lihat karakter','查看汉字'),()=>MD.open(w,'hanzi'),'tr-quiet'));
   return card;
  },grid);
 }
 function syntax(r){
  const source=r.chinese;
  if(!source.trim()){panel.append(label(t('Terjemahkan ke Mandarin dahulu.','请先翻译成中文。')));return}
  const original=box('tr-original');let at=0;
  const pts=Array.from(source);
  function apply(list){
   const updated=TranslatorGrammar.apply(source,list);
   if(rev){st.direction='zh-id';st.text=updated;st.prior=input.value;clearResult();repaint();return}
   const [a,b]=r.selection||[0,input.value.length];
   changeText(input.value.slice(0,a)+updated+input.value.slice(b));
   showTab(3);
  }
  panel.append(label(rev?t('Hasil Mandarin','中文译文'):t('Kalimat asli','原文'),'tr-overline'));
  for(const c of r.corrections){
   original.append(pts.slice(at,c.start).join(''),el('mark',c.severity==='error'?'tr-error':'tr-style',c.original||'│'));at=c.end;
  }
  original.append(pts.slice(at).join(''));
  panel.append(original,label(lang.pinyin(source),'tr-py'));
  if(!r.corrections.length){
   panel.append(box('tr-note',t('Tidak ditemukan kesalahan pada pola yang diperiksa.','已检查的句式未发现错误。')));
   if(r.translation)panel.append(el('p','',rev?r.text:r.translation));
   if(root.TSINGSHAN_PREVIEW?.loopback&&(!rev||r.complete)){
    if(size(source)<=160){
     const review=button(t('Periksa dengan model di Mac','用本机模型检查'),async()=>{
      if(ctrl)return;
      const job=ctrl=new AbortController();
      const cancel=button(t('Batal','取消'),()=>{job.abort();say(t('Dibatalkan.','已取消。'))});
      review.replaceWith(cancel);say(t('Memeriksa kalimat di Mac…','本机检查中…'));
      try{
       const {suggestion}=await TranslationAnalysis.fetchJSON('/local-ai/review',{text:source},{signal:job.signal,timeout:90000});
       if(st.result!==r||job.signal.aborted||source!==r.chinese)return;
       const confirmed=TranslatorGrammar.confirmSuggestion(source,suggestion,rev?'target':'source');
       if(!confirmed){say(t('Tidak ada saran tambahan yang dapat dikonfirmasi.','暂无可确认的其他建议。'));return}
       r.cloudCorrections.push(confirmed.correction);
       r.cloudGrammar.push(confirmed.rule);
       core.finalize(r);
       if(!r.previewTranslation.length&&typeof suggestion.meaning==='string')r.previewTranslation=[suggestion.meaning];
       say(t('Tinjau saran mesin sebelum menerapkannya.','请先核对机器建议。'));
      }catch{
       if(!job.signal.aborted&&st.result===r)say(t('Model belum dapat memeriksa kalimat ini. Hasil pemeriksaan lokal tetap tersedia.','本机模型暂时无法检查，请查看本地规则。'));
      }finally{if(ctrl===job){ctrl=null;if(st.result===r)draw()}}
     });
     if(ctrl)panel.append(button(t('Batal','取消'),()=>ctrl?.abort()));else panel.append(review);
    }else panel.append(label(t('Pilih satu bagian hingga 160 karakter untuk ulasan model di Mac.','请选择不超过 160 字的片段，使用本机模型检查。')));
   }
  }else{
   panel.append(label(t('Usulan perbaikan','修改建议'),'tr-overline'),phrase(lang.tokens(r.preview)),label(lang.pinyin(r.preview),'tr-py'),el('p','',r.previewTranslation.join(' ')||t('Arti lengkap perlu ditinjau.','译文待核对。')),box('tr-flex',sound(r.preview),copy(r.preview),button(t('Terapkan semua','全部采用'),()=>apply(r.corrections),'tr-primary')));
   for(const c of r.corrections){
    const fix=illustrate(r,c);fix.append(button(t('Terapkan saran ini','采用这条建议'),()=>apply([c]),'tr-quiet'));panel.append(fix);
   }
  }
  const shown=new Set();
  for(const p of r.patterns){
   if(shown.has(p.pattern))continue;
   shown.add(p.pattern);
   panel.append(box('tr-rule',el('h3','',p.pattern),el('p','',p.explanation),...p.examples.map(e=>example(e.zh,e.pinyin,e.idText))));
  }
 }
 function offer(r){
  const blocks=core.plan(r);
  const actions=box('tr-flex');
  const area=box('tr-offer',label(t('Terjemahkan bagian yang belum dikenal','翻译未识别部分'),'tr-title'),actions);
  panel.append(area);
  const work=new AbortController();
  const valid=()=>screen===host&&st.result===r&&area.isConnected;
  const local=button(t('Model di Mac','本机模型'),()=>translate('mac'));
  const browser=button(t('Model peramban','浏览器翻译'),()=>translate('browser'));
  const external=button(t('Tinjau dan gunakan Gemini','查看并使用 Gemini'),()=>askCloud());
  if(ctrl){
   actions.append(button(t('Batal','取消'),()=>{ctrl?.abort();say(t('Dibatalkan.','已取消。'))}));
   return;
  }
  if(root.TSINGSHAN_PREVIEW?.loopback)actions.append(local);
  if(root.Translator?.create)actions.append(browser);
  if(root.TSINGSHAN_PREVIEW?.external)actions.append(external);
  area.append(label(blocks.length+(root.TSINGSHAN_PREVIEW?.external?t(' bagian · Gemini hanya menerima teks setelah Anda setujui.',' 段 · 仅在同意后发送给 Gemini。'):t(' bagian · Gemini nonaktif. Hasil model lokal perlu diperiksa.',' 段 · Gemini 未启用。本机结果需核对。'))));
  if(!actions.childElementCount)area.firstChild.textContent=t('Model perangkat belum tersedia','设备模型暂不可用');
  async function askCloud(){
   external.disabled=true;
   try{
    const q=await gateway.quota(work.signal);
    if(!valid())return;
    if(!q.available)return say(t('Gemini nonaktif di lingkungan uji. Gunakan kamus atau model perangkat.','测试环境未启用 Gemini，请使用本地功能。'));
    if(q.remaining<blocks.length)return say(t('Sisa permintaan hari ini ','剩余次数 ')+q.remaining+' / '+q.limit+t('. Pilih teks lebih pendek.','，请缩短文本。'));
    const d=el('dialog','tr tr-dialog',el('h2','',t('Izin untuk satu terjemahan','本次翻译授权')),
     el('p','',t('Google Gemini akan memproses bagian berikut dan konteksnya. Layanan gratis dapat ditinjau manusia. Jangan kirim data pribadi atau rahasia. Tidak ada kontribusi publik.','以下内容将发送到 Google Gemini，免费服务可能由人工审核。请勿提交隐私或机密信息。不会公开投稿。')),
     label(blocks.length+t(' permintaan dari sisa ',' 次，剩余 ')+q.remaining));
    for(const b of blocks)d.append(el('p','tr-line',b.context&&label(t('Konteks · ','上下文 · ')+b.context),b.parts.map(x=>x.text).join('')));
    d.append(box('tr-flex',button(t('Tetap lokal','仅本地'),()=>d.close()),button(t('Setuju dan kirim','同意并发送'),()=>{d.close();if(valid())translate('cloud')},'tr-primary')));
    wordDialog=d;document.body.append(d);d.onclose=()=>d.remove();d.showModal();
   }catch{if(valid())say(t('Layanan Gemini belum tersedia untuk profil uji ini.','此测试账号暂不可用。'))}
   finally{external.disabled=false}
  }
  async function translate(via){
   if(ctrl||!valid())return;
   const job=ctrl=work,signal=job.signal;
   let translator;
   const cancel=button(t('Batal','取消'),()=>{job.abort();say(t('Dibatalkan.','已取消。'))});
   actions.replaceChildren(cancel);area.setAttribute('aria-busy','true');
   try{
    if(via==='browser'){
     if(!confirm(t('Peramban mungkin perlu mengunduh paket bahasa. Lanjutkan?','浏览器可能需要下载语言包。继续？')))return;
     translator=await root.Translator.create({sourceLanguage:rev?'id':'zh',targetLanguage:rev?'zh':'id',signal});
    }
    for(const [i,block] of blocks.entries()){
     if(signal.aborted||st.result!==r)return;
     say(t('Menerjemahkan bagian ','翻译中 ')+(i+1)+' / '+blocks.length+'…');
     const texts=block.parts.map(x=>x.text);
     let values,remote;
     if(via==='mac')values=(await TranslationAnalysis.fetchJSON('/local-ai/translate',{texts,context:block.context,direction:st.direction},{signal,timeout:120000})).translations;
     if(via==='cloud'){
      remote=await gateway.send(r,block,signal,true);
      values=remote.sentences.map(s=>s.translation);
      if(remote.sentences.some((s,j)=>s.text!==texts[j]))throw Error('Rentang kalimat berbeda.');
     }
     if(via==='browser'){
      values=[];
      for(const x of texts)values.push(await translator.translate(x,{signal}));
     }
     if(signal.aborted||st.result!==r)return;
     core.accept(r,block,values,via,remote);
    }
    say(t('Hasil mesin perlu diperiksa, khususnya nama, waktu, dan istilah khusus.','请核对机器翻译中的姓名、时间和专业术语。'));
   }catch{
    if(!signal.aborted&&st.result===r)say(t('Terjemahan mesin belum dapat digunakan atau hasilnya tidak lengkap. Bagian yang berhasil tetap ditampilkan.','翻译未完成，已完成的部分仍然保留。'));
   }finally{
    translator?.destroy();
    if(ctrl===job){ctrl=null;if(st.result===r)draw()}
   }
  }
 }
 host.replaceChildren(rootEl);
 update();draw();

 rootEl.append(box('tr-foot',icon('shield'),t('Teks tidak disimpan otomatis. Analisis awal berlangsung di perangkat.','文本不会自动保存，优先在本地分析。')));
}
root.TsTranslator={render,stop};
})(window);
