(function(){
'use strict';
const $=id=>document.getElementById(id);
const host=$('mdView'),P=window.Personal;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('md:'+k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem('md:'+k,JSON.stringify(v))}catch{}};
let pref={lang:'id',dir:'zh-id',theme:'light',...get('prefs',{})},index,selected,tab='word',opts={},stack=[],view='',page=1,token=0,loading,usageReady=false,toastId;
let filters={level:'',pos:'',radical:''},q='',results=[],historyKey=()=> 'history:'+ (window.TsingshanStorage.scope||'guest');
const t=(id,zh)=>pref.lang==='zh'?zh:id,rev=()=>pref.dir==='id-zh';
const E=(tag,cls,...kids)=>{let n=document.createElement(tag);if(cls)n.className=cls;for(let k of kids.flat())if(k!==undefined&&k!==null&&k!==false)n.append(k);return n};
const box=(cls,...kids)=>E('div',cls,...kids);
const button=(label,click,cls='md-btn',title='')=>{const b=E('button',cls,label);b.type='button';b.onclick=click;if(title){b.setAttribute('aria-label',title);b.title=title}return b};
const paths={
 translate:'M2 5h12M8 2v3m3 0c-1 6-4 9-9 11M5 8c1 3 3 5 6 7m0 6 5-13 5 13m-8-4h6',
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
 learn:'M12 6C8 3 5 4 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',
 dashboard:'M6 5H4v17h16V5h-2M9 3h6v4H9zM8 12h8m-8 5h5',
 notes:'M5 3h14v18H5V3M3 7h4m-4 5h4m-4 5h4m3-9h6m-6 4h4',
 account:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
 training:'M8 7h8q3 0 4 4l2 7q-1 5-6-1H8q-5 6-6 1l2-7q1-4 4-4M6 12h4m-2-2v4m7-2h.2m2.5-2h.2',
 cards:'M3 7h15v14H3zM7 3h14v13m-14-2h7m-7 3h4',
 progress:'M4 20v-5m6 5v-9m6 9v-5m5 5V9M3 10l7-6 5 4 6-6',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 copy:'M9 8h12v13H9zM5 16H3V3h12v2',
 favorite:'M6 3h12v18l-6-4-6 4z',
 ocr:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0m-7 7v5m-3 0h6',
 draw:'M3 21l2-6L17 3q2-2 4 0 2 2 0 4L9 19zM15 5l4 4M13 21h8',
 moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 swap:'M3 8h17l-5-5M21 16H4l5 5',
 filter:'M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 next:'M4 12h16m-6-6 6 6-6 6'
};
function icon(key){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','md-icon');p.setAttribute('d',paths[key]);svg.append(p);return svg}
const action=(k,label,fn,cls='md-action')=>button(icon(k),fn,cls,label);
function toast(s){const el=$('toast');el.textContent=s;el.classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),3600)}
function speak(s,lang='zh-CN'){
 if(!s)return;
 if(!window.speechSynthesis)return toast(t('Suara tidak tersedia di perangkat ini.','此设备不支持朗读。'));
 const a=new SpeechSynthesisUtterance(s);a.lang=lang;a.rate=.87;
 const voices=speechSynthesis.getVoices(),v=voices.find(v=>v.lang.replace('_','-')===lang)||voices.find(v=>v.lang.startsWith(lang.slice(0,2)));
 if(v)a.voice=v;
 a.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast(t('Periksa paket suara perangkat.','请检查设备的语音包。'))};
 speechSynthesis.cancel();speechSynthesis.speak(a);
}
async function copy(s){try{await navigator.clipboard.writeText(s);toast(t('Teks disalin','已复制'))}catch{toast(t('Pilih teks untuk menyalinnya.','请选择文字复制。'))}}
function script(src){return new Promise((ok,no)=>{const s=E('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
async function data(name){const r=await fetch('data/'+name+'.json');if(!r.ok)throw Error(name);return r.json()}
const byId=id=>index?.ids.get(id),find=h=>index?.terms.get(h),words=()=>index?.list||[];
const go=name=>window.TsingshanApp.setView(name);
const reset=()=>{filters={level:'',pos:'',radical:''};q='';page=1};
function query(s='',level=''){reset();q=String(s).trim().slice(0,240);filters.level=level;go('home')}
function remember(s){if(s&&s.length<=60)put(historyKey(),[s,...recent().filter(v=>v!==s)].slice(0,10))}
const recent=()=>{const a=get(historyKey(),[]);return Array.isArray(a)?a.filter(s=>typeof s==='string'):[]};
function open(w,next='word'){
 if(!w)return;
 if(view==='home')remember(q||w.hanzi);
 if(view==='detail')stack.push({view,selected,tab});else stack=[{view:view||'home'}];
 selected=w;tab=next;go('detail');
}
function back(){const last=stack.pop();if(last?.view==='detail'){selected=last.selected;tab=last.tab}go(last?.view||'home')}
function practice(o){opts=o||{};go(o?.mode==='flash'?'cards':'training')}
function apply(changes,explicit=true){
 pref={...pref,...changes};put('prefs',pref);
 document.documentElement.lang=t('id','zh-CN');document.documentElement.dataset.theme=pref.theme;
 if(explicit)P.preferences(pref);
 if(view){chrome();if(!('theme' in changes&&Object.keys(changes).length===1&&view!=='account'))draw()}
}
const navNames={home:['Beranda','首页'],translate:['Penerjemah','翻译'],learn:['Belajar','学习'],dashboard:['Ujian','考试'],notes:['Catatan','笔记'],account:['Profil','我的'],training:['Permainan','游戏'],cards:['Kartu hafalan','单词卡'],progress:['Progres','学习进度']};
const exams=['dashboard','simulation','results','sources','listening','reading','writing','archive'];
const active=()=>exams.includes(view)?'dashboard':view==='detail'?'home':['vocab','grammar','radical','vocabQuiz','flashcards','matching','vocabReview','indo'].includes(view)?'learn':view;
const jump=name=>{if(name==='home')reset();go(name)};
function chrome(){
 document.body.classList.toggle('md-exam',exams.includes(view));
 document.body.dataset.screen=view;
 $('mdNav').replaceChildren(...Object.keys(navNames).map(k=>button([icon(k),t(...navNames[k])],()=>jump(k),'md-tab '+(active()===k?'md-on':''))));
 const u=P.profile(),auth=t('Masuk','登录');
 $('mdActions').replaceChildren(button(t('中文','ID'),()=>apply({lang:t('zh','id')}),'md-head'),action(pref.theme==='dark'?'sun':'moon',t('Ubah tema','切换主题'),()=>apply({theme:pref.theme==='dark'?'light':'dark'}),'md-head'),button([icon('account'),u?u.name.split(' ')[0].slice(0,12):auth],()=>go('account'),'md-login',u?.name||(window.TSINGSHAN_PREVIEW?t('Masuk akun simulasi','模拟登录'):t('Masuk dengan Google','使用 Google 登录'))));
 $('mobileMenuBtn').querySelector('span').textContent=t('Menu','菜单');
 $('installAppBtn').textContent=t('Pasang','安装');
 $('menuTitle').textContent=t('Menu belajar','学习菜单');
 document.querySelectorAll('.mobile-nav-item').forEach(b=>{const l=document.querySelector('.tab-btn[data-view="'+b.dataset.view+'"]').textContent.split(' · ');b.textContent=t(l.slice(1).join(' · '),l[0])});
}
function controls(w){
 return box('md-flex md-tools',action('sound',t('Dengarkan','朗读'),()=>rev()&&w.indonesia?speak(w.indonesia,'id-ID'):speak(w.hanzi)),action('copy',t('Salin','复制'),()=>copy(w.hanzi+' · '+w.pinyin+' · '+w.indonesia)),action('favorite',t('Simpan favorit','收藏'),()=>P.save(w,'favorite')),action('notes',t('Tambahkan ke catatan','加入笔记'),()=>P.save(w,'note')));
}
function marked(s,v){
 const f=document.createDocumentFragment();let i=v?s.indexOf(v):-1;
 if(i<0)f.append(s);else f.append(s.slice(0,i),E('mark','',v),s.slice(i+v.length));return f;
}
function result(w){
 const h=w.hanzi==='钟'&&q==='鍾'?q:w.traditional.includes(q)&&!w.hanzi.includes(q)?w.traditional:w.hanzi;
 const advanced=filters.level==='HSK7-9'?w.sources.filter(s=>s.level==='HSK7-9'):[];
 const fieldText=k=>advanced.length?[...new Set(advanced.map(s=>s[k]))].join(k==='pinyin'?', ':' / '):w[k];
 const label=E('strong','md-zi',marked(h,q)),meaning=E('span','md-def',fieldText('indonesia')||t('Makna perlu diperiksa','释义待核实'));
 const tags=w.levels.map(v=>v==='Tambahan'?t('Tambahan','补充词'):v.replace('HSK','HSK ')).join(' · ');
 const main=button([box('md-flex',rev()?meaning:label,E('span','md-py',fieldText('pinyin')),E('small','md-label',tags)),rev()?label:meaning,(w.review||advanced.length>0)&&E('small','md-review',t('Perlu ditinjau','待核对'))],()=>open(w),'md-hit');
 return box('md-result',main,controls(advanced.length?{...w,pinyin:fieldText('pinyin'),indonesia:fieldText('indonesia')}:w));
}
function heading(id,zh){return E('h2','md-heading',t(id,zh))}
function field(name,choices,value,change){
 const s=E('select','md-select');s.setAttribute('aria-label',name);
 for(const [v,l] of choices){const o=E('option','',l);o.value=v;s.append(o)}
 s.value=value;s.onchange=()=>change(s.value);return s;
}
const posLabels={'Kata kerja':'动词','Kata sifat':'形容词','Kata keterangan':'副词','Kata benda':'名词','Kata ganti':'代词','Kata penggolong':'量词','Preposisi':'介词','Konjungsi':'连词','Partikel':'助词','Kata bilangan':'数词','Kata seru':'叹词','Idiom':'成语','Kata kerja bantu':'助动词','Frasa kerja':'动词短语','Frasa nominal':'名词短语','Frasa sifat':'形容词短语','Frasa keterangan':'副词短语','Ungkapan':'惯用语'};
function home(){
 const content=box('md-content'),search=E('input','md-input'),form=E('form','md-search'),filter=box('md-filters'),dropdown=box('md-suggest');
 let timer;
 search.type='search';search.maxLength=240;search.autocomplete='off';search.value=q;search.id='mdSearch';
 search.placeholder=rev()?t('Cari arti, kata dasar, atau frasa…','输入印尼语单词、词根或短语…'):t('Cari Hanzi, pinyin, atau arti…','输入汉字、拼音或印尼语…');
 search.setAttribute('aria-label',search.placeholder);
 const toggle=button([icon('swap'),rev()?'Indonesia → 中文':'中文 → Indonesia'],()=>apply({dir:rev()?'zh-id':'id-zh'}),'md-pill');
 const filterBtn=button([icon('filter'),t('Filter','筛选')],()=>{filter.hidden=!filter.hidden;filterBtn.setAttribute('aria-expanded',String(!filter.hidden))},'md-quiet');
 filter.hidden=!Object.values(filters).some(Boolean);filterBtn.setAttribute('aria-expanded',String(!filter.hidden));
 function choose(k){return value=>{filters[k]=value;page=1;refresh()}}
 const levels=['HSK1','HSK2','HSK3','HSK4','HSK5','HSK6','HSK7-9','Tambahan'];
 filter.append(field(t('Tingkat','等级'),[['',t('Semua tingkat','所有等级')],...levels.map(v=>[v,v==='Tambahan'?t('Tambahan','补充词'):v.replace('HSK','HSK ')])],filters.level,choose('level')),
 field(t('Kelas kata','词性'),[['',t('Semua kelas kata','所有词性')],...Object.keys(posLabels).map(v=>[v,t(v,posLabels[v])])],filters.pos,choose('pos')),
 field(t('Radikal','部首'),[['',t('Semua radikal','所有部首')],...[...index.radicals].sort((a,b)=>(MD.chars[a]?.strokes||0)-(MD.chars[b]?.strokes||0)).map(v=>[v,v])],filters.radical,choose('radical')),button(t('Atur ulang','重置'),()=>query(),'md-quiet'));
 const submit=E('button','md-submit',icon('search'),E('span','',t('Cari','搜索')));submit.type='submit';submit.setAttribute('aria-label',t('Cari','搜索'));
 form.append(search,submit);
 form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);q=search.value.trim();page=1;remember(q);refresh();search.blur()};
 search.oninput=()=>{q=search.value.trim();page=1;clearTimeout(timer);timer=setTimeout(()=>refresh(true),110)};
 search.onkeydown=e=>{if(e.key==='Escape'){search.value=q='';page=1;refresh()}};
 const methods=box('md-methods',...['ocr','mic','draw'].map((m,i)=>button([icon(m),[t('Gambar','图片'),t('Suara','语音'),t('Tulisan tangan','手写')][i]],()=>window.DictInput?window.DictInput.open(m):toast(t('Alat belum tersedia. Muat ulang halaman.','请重新加载页面。')),'md-quiet')),filterBtn);
 const panel=box('md-panel',box('md-flex md-between',E('h1','',t('Kamus Mandarin–Indonesia','汉语印尼语词典')),toggle),form,methods,filter,dropdown);
 host.replaceChildren(box('md-home',panel,content));
 function refresh(typing=false){
  if(!host.contains(content))return;
  dropdown.replaceChildren();content.replaceChildren();
  if(!q&&!Object.values(filters).some(Boolean)){start(content);return}
  results=index.search(q,{...filters,direction:pref.dir});
  const suggestions=typing&&q?results.slice(0,5).map(w=>w.hanzi):[];
  if(suggestions.length)dropdown.append(...suggestions.map(s=>button(s,()=>open(find(s)),'md-chip')));
  const count=E('strong','',results.length.toLocaleString(t('id-ID','zh-CN'))+t(' hasil',' 条结果'));
  const found=box('md-box md-list');
  content.append(box('md-flex md-between',count,button(t('Bersihkan','清空'),()=>query(),'md-quiet')));
  if(/kerja|pekerja|工作/.test(q))content.append(button(t('Pelajari imbuhan dari kata kerja →','学习 kerja 的派生词 →'),()=>go('indo'),'md-pill'));
  const phrase=index.segment(q);
  if(phrase.length>1&&!find(q))content.append(box('md-flex',...phrase.slice(0,12).map(w=>button(w.hanzi,()=>open(w),'md-chip'))));
  if(!results.length){
   const picks=index.suggest(q);
   found.append(E('p','md-none',!usageReady?t('Memuat contoh…','正在加载例句…'):picks.length?t('Mungkin maksud Anda','您是否要找'):t('Coba kata yang lebih singkat atau hapus filter.','请缩短关键词或清除筛选条件。')),...picks.map(s=>button(s,()=>query(s),'md-chip')));
  }else{
   const more=button(t('Lihat lebih banyak','查看更多'),()=>{page++;append()},'md-btn');
   let offset=0;
   function append(){more.remove();const end=Math.min(page*30,results.length);while(offset<end)found.append(result(results[offset++]));if(end<results.length)found.append(more)}
   append();
  }
  content.append(found);
 }
 refresh();search.refresh=refresh;
}
function start(out){
 const h=recent();
 out.append(box('md-flex md-history',E('span','',h.length?t('Terakhir dicari','搜索历史'):t('Coba cari','试一试')),...(h.length?h.slice(0,6):['货','能力','与','nǐ hǎo','kerja']).map(x=>button(x,()=>query(x),'md-chip')),h.length?button(t('Hapus','清除'),()=>{put(historyKey(),[]);home()},'md-quiet'):null));
 const u=P.profile(),dt=new Date(),today=Math.floor(Date.UTC(dt.getFullYear(),dt.getMonth(),dt.getDate())/86400000);
 const w=words()[today%Math.max(1,Math.min(4995,words().length))];
 const daily=box('md-daily',box('md-flex md-between',E('span','md-kicker',t('Kata hari ini','每日一词')),E('span','md-small',w.level.replace('HSK','HSK '))),button([E('span','md-herozi',w.hanzi),E('span','',w.pinyin)],()=>open(w),'md-dailyword'),E('p','',w.indonesia),box('md-flex md-between',controls(w),button([t('Pelajari','查看详情'),icon('next')],()=>open(w),'md-quiet')));
 const quick=box('md-box md-quick',heading('Belajar cepat','快捷学习'),box('md-grid',...['learn','cards','training','notes'].map(k=>button([icon(k),k==='learn'?'HSK 1–9':t(...navNames[k])],()=>go(k),'md-tile'))));
 out.append(button([icon('translate'),t('Terjemahkan teks atau periksa kalimat','翻译与语法检查'),icon('next')],()=>go('translate'),'tr-shortcut'),box('md-below',daily,quick));
 if(u)out.append(button(u.total+t(' tersimpan · ',' 个收藏 · ')+u.due+t(' perlu diulang hari ini →',' 个今日待复习 →'),()=>go('progress'),'md-btn'));
 out.append(box('md-flex md-explore',button(t('Graf kata','关系图谱')+' · 能力',()=>open(find('能力'),'graph'),'md-quiet'),button(t('Bandingkan','辨析')+' · 和 / 与',()=>open(find('与'),'compare'),'md-quiet'),button('Bahasa Indonesia · 印尼语',()=>go('indo'),'md-quiet')));
}
function learn(){
 const levels=Array.from({length:6},(_,i)=>'HSK'+(i+1));
 const count=k=>words().reduce((n,w)=>n+w.sources.filter(s=>s.level===k).length,0);
 const group=(a,b,arr)=>box('md-box',heading(a,b),box('md-grid',...arr.map(k=>button([E('strong','',k.replace('HSK','HSK ')),E('small','',count(k).toLocaleString(t('id-ID','zh-CN'))+t(' entri',' 条'))],()=>query('',k),'md-tile'))));
 const download=E('a','md-quiet',t('Unduh kosakata HSK 7–9 (CSV)','下载 HSK 7–9 词表 (CSV)'));
 download.href='data/kosakata_hsk7_9.csv';download.download='kosakata_hsk7_9.csv';
 const examples=E('a','md-quiet',t('Contoh dan relasi HSK 1–9 (CSV)','下载 HSK 1–9 例句与词语关系 (CSV)'));
 examples.href='data/contoh-penggunaan.csv';examples.download='contoh-penggunaan.csv';
 host.replaceChildren(box('md-home',E('h1','',t('Belajar bahasa','语言学习')),group('Daftar awal · HSK 1–6','原词表 · HSK 1–6',levels),group('HSK 3.0 · Tingkat lanjut gabungan','HSK 3.0 · 高等合并词表',['HSK7-9']),box('md-flex',download,examples),E('p','md-info',t('Satu kata bisa tercatat di dua standar. Entri tingkat lanjut masih ditinjau. HSK mengelompokkan kosakata Mandarin.','同一个词可能归入不同标准。高等词表正在校对。HSK 等级仅对应中文词汇。')),box('md-box',heading('Materi dan latihan','课程与练习'),box('md-grid',...['indo','grammar','radical','vocab','flashcards','vocabQuiz','matching','vocabReview','training','cards','progress','dashboard'].map((k,i)=>button([['印','语','部','词','卡','问','配','习','玩','记','进','考'][i],E('strong','',t(['Bahasa Indonesia','Tata bahasa','Radikal','Kartu HSK 1–6','Kartu klasik','Kuis','Pencocokan','Revisi','Permainan','Kartu hafalan','Progres','Pusat ujian'][i],['印尼语','语法','部首','词表','经典单词卡','词汇测验','配对','复习','游戏','单词卡','进度','考试中心'][i]))],()=>go(k),'md-tile'))))));
}
function settings(){
 const toggle=(a,b,k,choices)=>E('label','md-opt',t(a,b),field(t(a,b),choices,pref[k],v=>apply({[k]:v})));
 $('mdPreferences').replaceChildren(box('md-box',heading('Pengaturan','设置'),box('md-flex',toggle('Bahasa menu','界面语言','lang',[['id','Indonesia'],['zh','简体中文']]),toggle('Arah belajar','学习方向','dir',[['zh-id','中文 → Indonesia'],['id-zh','Indonesia → 中文']]),toggle('Tema','主题','theme',[['light',t('Terang','浅色')],['dark',t('Gelap','深色')]])),button(t('Lanjutkan sebagai tamu','以访客身份继续'),()=>go('home'),'md-quiet')));
 if(P.isLoggedIn())$('mdPreferences').querySelector('button').remove();
 $('googleLoginBtn').textContent=(window.TSINGSHAN_PREVIEW?t('Masuk akun simulasi','模拟登录'):t('Masuk dengan Google','使用 Google 登录'));$('googleLogoutBtn').textContent=t('Keluar','退出登录');
 P.settings($('mdPrivacy'));
}
function draw(){
 if(view==='account'){settings();return}
 if(!host.classList.contains('active'))return;
 const id=++token;
 const render=()=>{
  if(id!==token||!host.classList.contains('active'))return;
  host.replaceChildren();
  if(view==='translate')window.TsTranslator.render(host,index);
  if(view==='home')home();
  if(view==='learn')learn();
  if(view==='indo')window.Indo.render(host);
  if(view==='detail')window.Detail.render(host,selected,tab);
  if(view==='notes'||view==='progress')P.render(view,host);
  if(view==='cards'||view==='training'){window.Training.render(host,{mode:view==='cards'?'flash':'game',...opts});opts={}}
 };
 const failure=()=>{if(id===token)host.replaceChildren(button(t('Muat ulang kamus','重新加载词典'),()=>location.reload(),'md-btn'))};
 if(index&&(usageReady||['home','learn','indo'].includes(view)))render();
 else{host.replaceChildren(E('p','md-info',t('Memuat kamus…','正在加载词典…')));(view==='home'?loading:MD.ready).then(render).catch(failure)}
}
function route(name){
 token++;if(view==='translate')window.TsTranslator.stop();window.Training?.stop();view=name;chrome();
 if(['home','translate','learn','training','cards','notes','progress','detail','indo'].includes(name)){
  host.classList.add('active');draw();return true;
 }
 host.replaceChildren();if(name==='account')settings();return false;
}
const MD=window.MD={t,go,rememberTab:name=>{tab=name},route,query,open,back,practice,speak,copy,toast,words,find,byId,direction:()=>pref.dir,segment:s=>index?.segment(s)||[],chars:{}};
apply({},false);
MD.core=script('data/vocabulary-data.js');
MD.examples=MD.core.then(()=>script('data/vocabulary-usage-complete.js'));
loading=Promise.all([MD.core,data('advanced').catch(()=>{toast(t('Daftar lanjutan belum tersedia','高等词表未加载'));return {advanced:[],additional:[]}}),data('characters').catch(()=>({}))]).then(([,adv,chars])=>{
 MD.chars=chars;index=VocabIndex.build(window.TSINGSHAN_VOCAB_DATA.vocabulary,adv,chars);
});
MD.ready=loading.then(async()=>{
 await MD.examples;
 index.hydrate(window.TSINGSHAN_VOCAB_USAGE);usageReady=true;
 P.init();if(view==='home')$('mdSearch')?.refresh?.();
});
MD.ready.catch(()=>toast(t('Sebagian data kamus belum termuat. Coba muat ulang.','词典尚未完全加载，请刷新。')));
$('mdBrand').onclick=()=>jump('home');
window.addEventListener('personalpreferences',e=>{if(Object.entries(e.detail).some(([k,v])=>pref[k]!==v))apply(e.detail,false)});
let scopeOnScreen='';window.addEventListener('personalchange',()=>{const now=P.profile()?.uid||'',switching=scopeOnScreen!==now;scopeOnScreen=now;if(view){chrome();if(switching&&['cards','training','notes','progress'].includes(view))draw();if(view==='home'&&$('mdSearch')&&!q)$('mdSearch')?.refresh?.();if(view==='account')settings()}});
document.addEventListener('selectionchange',()=>{
 const s=String(window.getSelection()||'').trim(),b=$('mdSelection');b.hidden=true;
 if(view==='translate')return;
 if(!s||s.length>32||!/\p{Script=Han}/u.test(s)||!index||!document.querySelector('main').contains(window.getSelection()?.anchorNode))return;
 const w=find(s);
 b.replaceChildren(button(t('Cari','搜索')+' '+s,()=>query(s),'md-pill'),w&&button(t('Catat','记笔记'),()=>P.save(w,'note'),'md-pill')||'');b.hidden=false;
});
new ResizeObserver(()=>document.documentElement.style.setProperty('--md-header',(document.querySelector('header').offsetHeight+($('mdNav').offsetTop===0?0:matchMedia('(min-width:851px)').matches?48:0))+'px')).observe(document.querySelector('header'));
})();
