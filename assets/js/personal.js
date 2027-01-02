(function(){
'use strict';
const S=window.TsingshanStorage, sync=window.TsingshanSync;
const md=()=>window.MD, t=(id,zh)=>md()?.t?.(id,zh)||id;
const auth=()=>window.TsingshanAuth?.current?.(), owner=()=>auth()?.uid;
const isLoggedIn=()=>!!owner()&&S.scope==='user_'+owner();
const alertUser=(id,zh)=>md()?.toast?.(t(id,zh));
const builtins=()=>[
 {id:'inbox',name:t('Kosakata saya','我的生词'),icon:'📗'},
 {id:'favorite',name:t('Favorit','收藏'),icon:'★'},
 {id:'flash',name:t('Kartu hafalan','单词卡'),icon:'▤'}
];
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_.:-]{1,150}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
const safeString=(x,max=2500)=>typeof x==='string'?x.slice(0,max):'';
const number=(v,limit=Number.MAX_SAFE_INTEGER)=>Number.isFinite(v)?Math.min(limit,Math.max(0,v)):0;
const today=ms=>{const dt=new Date(ms);return [dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-')};
const date=ms=>ms?new Date(ms).toLocaleDateString(t('id-ID','zh-CN'),{day:'numeric',month:'short',year:'numeric'}):'—';
const titleOf=w=>w?.hanzi||w?.indonesia||'';
const makeId=()=>crypto.randomUUID();
// Keep independent device counters so simultaneous sessions cannot erase a day's work.
function dayKey(ms){
 let device=S.peekLocal('personal_device');
 if(!validId(device)){device=makeId();S.setLocal('personal_device',device)}
 return 'd:'+today(ms)+':'+device;
}
const prefKeys={lang:['id','zh'],theme:['light','dark'],dir:['id-zh','zh-id']};
const validPrefs=p=>Object.fromEntries(Object.entries(prefKeys).filter(([k,v])=>v.includes(p?.[k])).map(([k])=>[k,p[k]]));
const pendingKey='tsingshan_continue_v1';
let appReady=false,activeHost,viewName,settingsHost,activeDialog,activeFolder='',term='',sort='recent',visibleCount=40;
let selected=new Set(),statusKey='waiting',lastPrefs='',cache,cacheUser,cacheSource;
function emit(name,data){
 if(window.dispatchEvent&&typeof CustomEvent!=='undefined')window.dispatchEvent(new CustomEvent(name,{detail:data}));
}
function read(){
 if(!isLoggedIn())return {};
 const raw=S.peekLocal(sync.PERSONAL_KEY);
 if(cache&&cacheUser===owner()&&cacheSource===raw)return cache;
 const result=JSON.parse(raw||'{}');
 if(!result||Array.isArray(result)||typeof result!=='object')throw Error('Invalid notebook');
 cache=result;cacheSource=raw;cacheUser=owner();return result;
}
function entries(map,prefix){
 return Object.entries(map).filter(([key,v])=>key.startsWith(prefix+':')&&validId(key.slice(2))&&v&&typeof v==='object'&&!Array.isArray(v))
  .map(([key,v])=>({...v,id:key.slice(2)}));
}
function change(apply){
 if(!isLoggedIn())return false;
 try{
  const updated={...read()};
  apply(updated);
  sync.savePersonal(updated,owner());
  emit('personalchange');
  return true;
 }catch(e){
  syncStatus('error');
  alertUser(e.message==='Quota'?'Ruang sinkronisasi hampir penuh. Ekspor catatan lalu kurangi data.':'Perubahan gagal disimpan. Periksa ruang penyimpanan.',
   e.message==='Quota'?'同步空间不足。请先导出笔记并清理数据。':'保存失败，请检查存储空间。');
  return false;
 }
}
function wordOf(id,n){
 if(!validId(id))return null;
 const base=md()?.byId?.(id);
 if(!base&&!n?.custom)return null;
 const w=base?{...base}:{id,hanzi:safeString(n.custom.hanzi,120),indonesia:safeString(n.custom.indonesia,300),pinyin:safeString(n.custom.pinyin,240),level:t('Pribadi','自建'),uses:[],related:[],custom:true};
 if(n?.example&&n?.translation)w.uses=[{jenis:t('Contoh pribadi','个人例句'),hanzi:safeString(n.example),indonesia:safeString(n.translation),pinyin:safeString(n.reading)},...(w.uses||[])];
 return w;
}
function notes(map=read()){
 const known=new Set([...builtins(),...entries(map,'f')].map(f=>f.id));
 return entries(map,'n').map(n=>{
  const ids=Array.isArray(n.folders)?n.folders.filter(k=>known.has(k)):[];
  return {...n,folders:ids.length?ids:['inbox'],w:wordOf(n.id,n)};
 });
}
function folders(){
 if(!isLoggedIn())return [];
 const map=read(),items=notes(map);
 return [...builtins(),...entries(map,'f')].map(f=>{
  const rows=items.filter(n=>n.folders.includes(f.id));
  const updated=rows.reduce((v,n)=>Math.max(v,number(n.updated)),number(f.updated));
  return {...f,name:safeString(f.name,60),updated,words:rows.map(n=>n.w).filter(w=>w?.hanzi&&w?.indonesia),count:rows.length};
 });
}
function legacy(i){
 try{return isLoggedIn()?JSON.parse(S.peekLocal(S.TRACKED_KEYS[i])||'{}'):{}}
 catch{return {}}
}
function stats(id,map=read(),old){
 const x=map['s:'+id];
 const base=!x&&/^hsk[1-6]-\d{4}$/.test(id)?old||legacy(1):null;
 return {mastery:x?number(x.mastery,3):base?.mastery?.[id]?3:0,due:number(x?.due),wrong:x?number(x.wrong):number(base?.errors?.[id]?.count),
  last:number(x?.last),attempts:number(x?.attempts),interval:number(x?.interval,365),ease:number(x?.ease,3)||2.5,streak:number(x?.streak)};
}
function summary(){
 const map=read(),items=notes(map),old=legacy(1),now=Date.now(),saved=items.filter(n=>n.w?.hanzi&&n.w?.indonesia);
 const mastered=saved.filter(n=>stats(n.id,map,old).mastery===3);
 return {items,saved,mastered:mastered.length,total:saved.length,due:saved.filter(n=>stats(n.id,map,old).due<=now).map(n=>n.w),
  folders:entries(map,'f').length,old};
}
function profile(){
 if(!isLoggedIn())return null;
 const s=summary();
 return {name:auth().displayName||auth().email||t('Akun Google','Google 账号'),uid:owner(),email:auth().email||'',
  ...validPrefs(read().profile),total:s.total,folders:s.folders,mastered:s.mastered,due:s.due.length};
}
function preferences(p){
 const current=validPrefs(read().profile);
 if(!p)return current;
 const next={...current,...validPrefs(p)};
 if(!isLoggedIn()||Object.keys(next).every(k=>current[k]===next[k]))return current;
 if(change(m=>{m.profile={...m.profile,...next}})){lastPrefs=JSON.stringify(next);return next}
 return current;
}
function record(id,{correct,rating,duration=0,mode='game'}={}){
 if(!isLoggedIn()||!validId(id))return false;
 const now=Date.now(),map=read(),prev=stats(id,map),flash=mode==='flash';
 const grade=Number.isInteger(rating)&&rating>=0&&rating<=3?rating:correct?(prev.streak?3:2):0;
 const right=typeof correct==='boolean'?correct:grade>=2;
 // SM-2 with four feedback buttons, short relearning steps and a one-year cap.
 const quality=[0,2,4,5][grade];
 const ease=Math.max(1.3,Math.min(3,prev.ease+(0.1-(5-quality)*(0.08+(5-quality)*0.02))));
 const streak=grade>=2?prev.streak+1:0;
 const interval=streak===0?0:streak===1?1:streak===2?6:Math.min(365,Math.round(prev.interval*prev.ease));
 const due=now+(interval?interval*86400000:grade===0?60000:600000);
 return change(m=>{
   m['s:'+id]={mastery:grade,due,wrong:prev.wrong+(right?0:1),last:now,attempts:prev.attempts+1,streak,ease,interval};
   const key=dayKey(now),d=m[key]||{};
   m[key]={flash:number(d.flash)+Number(flash),games:number(d.games)+Number(!flash),
    right:number(d.right)+Number(!flash&&right),seconds:number(d.seconds)+Math.round(number(duration,86400)),
    mastered:number(d.mastered)+Number(grade===3&&prev.mastery!==3),updated:now};
 });
}
function compactExam(pkg,part,r){
 const ms=Date.parse(r?.finishedAt);
 if(!/^H[2-6]\d{4}$/.test(pkg)||!Number.isFinite(ms))return null;
 return {pkg,part,at:ms,correct:number(r.correct),total:number(r.total),manual:number(r.manualAnswered),seconds:number(r.durationSeconds)};
}
function recordExam(pkg,part,r){
 const row=compactExam(pkg,part,r);
 if(!isLoggedIn()||!row||!['simulation','target','listening','reading','writing'].includes(part))return;
 const key='x:'+pkg+'-'+part+'-'+row.at;
 if(!read()[key])change(m=>{m[key]=row});
}
function history(){
 const rows=new Map();
 for(const [pkg,section] of Object.entries(legacy(0)))for(const [part,r] of Object.entries(section?.results||{})){
  const x=compactExam(pkg,part,r);if(x)rows.set([pkg,part,x.at].join('-'),x);
 }
 for(const x of entries(read(),'x'))rows.set(x.id,x);
 return [...rows.values()].sort((a,b)=>b.at-a.at);
}
function statusText(){
 const messages={waiting:['Menunggu sinkronisasi','等待同步'],saving:['Sedang menyimpan…','正在保存…'],saved:['Tersimpan di cloud','已保存到云端'],error:['Gagal menyimpan. Periksa akun.','保存失败，请检查账号。']};
 return t(...messages[statusKey]);
}
function syncStatus(key){
 statusKey=key;
 for(const n of document.querySelectorAll?.('.pn-sync')||[]){
  n.textContent=statusText();n.dataset.state=key;
 }
}
function create(tag,text,css){
 const n=document.createElement(tag);
 if(text!=null)n.textContent=String(text);
 if(css)n.className=css;
 return n;
}
const box=(css,...children)=>{const n=create('div',null,css);n.append(...children.filter(Boolean));return n};
const bar=(...nodes)=>box('pn-bar',...nodes),info=text=>create('p',text,'pn-info');
function btn(label,fn,css=''){
 const b=create('button',label,'pn-button '+css);
 b.type='button';b.onclick=fn;return b;
}
function field(label,value='',limit=300,tag='input'){
 const input=create(tag);input.value=safeString(value,limit);input.maxLength=limit;
 const node=create('label',label,'pn-field');node.append(input);
 return {node,input,read:()=>input.value.trim().slice(0,limit)};
}
function select(label,items,selected){
 const el=create('select');el.setAttribute('aria-label',label);
 for(const [key,title] of items){const o=create('option',title);o.value=key;el.append(o)}
 el.value=selected;return el;
}
function ask(title){
 closeDialog();
 const d=create('dialog',null,'pn pn-dialog');
 const h=create('h2',title);h.id='pn-dlg-title';d.setAttribute('aria-labelledby',h.id);
 const close=btn('×',closeDialog,'pn-close');close.setAttribute('aria-label',t('Tutup','关闭'));
 d.append(box('pn-heading',h,close));document.body.append(d);
 activeDialog=d;
 d.onclose=()=>{if(activeDialog===d)activeDialog=null;d.remove()};
 d.showModal();return d;
}
function closeDialog(){if(activeDialog){const d=activeDialog;activeDialog=null;d.close();d.remove()}}
function confirmDialog(label,text,action,verb=t('Hapus','删除')){
 const d=ask(label);
 d.append(info(text),bar(btn(t('Batal','取消'),closeDialog),btn(verb,()=>{closeDialog();action()},'pn-danger')));
}
function cancelLogin(){try{sessionStorage.removeItem(pendingKey)}catch{}}
function requireLogin(options={}){
 if(isLoggedIn())return true;
 const d=ask(window.TSINGSHAN_PREVIEW?t('Simpan di profil uji','保存到测试账号'):t('Simpan progres dengan akun Google','登录 Google 保存学习进度'));
 d.append(info(window.TSINGSHAN_PREVIEW?t('Gunakan profil fiktif di Mac ini. Gunakan hanya data contoh.','只使用本机测试账号和模拟数据。'):t('Masuk untuk menyimpan kosakata, membuat catatan dan mengulangnya di perangkat lain.','登录后即可保存生词、记录笔记并在其他设备上复习。')),
   bar(btn(t('Nanti saja','稍后再说'),()=>{cancelLogin();closeDialog()}),btn((window.TSINGSHAN_PREVIEW?t('Masuk akun simulasi','模拟登录'):t('Masuk dengan Google','使用 Google 登录')),()=>{
    const data={at:Date.now(),id:options.id,kind:options.kind,view:options.view,folder:options.folder,mode:options.mode,review:options.review,
      ids:(options.words||[]).map(w=>w.id).filter(validId)};
    try{sessionStorage.setItem(pendingKey,JSON.stringify(data))}catch{}
    closeDialog();
    if(!window.TsingshanAuth?.signIn())md()?.go('account');
   },'pn-primary')));
 return false;
}
function continueAction(){
 if(!appReady||!isLoggedIn()||syncedUser!==owner())return;
 let data;
 try{data=JSON.parse(sessionStorage.getItem(pendingKey)||'null')}catch{}
 if(!data||!Number.isFinite(data.at)||Date.now()-data.at>600000||data.at>Date.now()){cancelLogin();return}
 if(validId(data.id)){
  const w=md()?.byId?.(data.id);if(!w)return;
  cancelLogin();save(w,data.kind);
 }else if(['notes','progress'].includes(data.view)){
  cancelLogin();md().go(data.view);
 }else if(['game','flash'].includes(data.mode)){
  const words=(Array.isArray(data.ids)?data.ids:[]).filter(validId).map(id=>wordOf(id,read()['n:'+id])).filter(Boolean);
  const review=['wrong','due'].includes(data.review)?data.review:undefined;
  cancelLogin();md().practice({folder:data.folder,mode:data.mode,review,...(words.length?{words}:{})});
 }else cancelLogin();
}
function save(w,kind='note'){
 if(!w||!validId(w.id)||!requireLogin({id:w.id,kind}))return false;
 const id=w.id,old=read()['n:'+id];
 if(kind!=='favorite'&&kind!=='flash'){editNote(w,old);return true}
 if(old?.folders?.includes(kind)){
  alertUser('Kata ini sudah ada di koleksi.','此词已在收藏夹中。');return false;
 }
 const now=Date.now();
 const ok=change(m=>{m['n:'+id]={...old,created:old?.created||now,updated:now,folders:[...(old?.folders||[]),kind]}});
 if(ok){alertUser(kind==='favorite'?'Favorit disimpan di perangkat.':'Kartu disimpan di perangkat.',kind==='favorite'?'已在本机收藏。':'单词卡已保存到本机。');repaint()}
 return ok;
}
function editFolder(f){
 const d=ask(f?t('Ubah folder','编辑文件夹'):t('Folder baru','新建文件夹'));
 const name=field(t('Nama folder','名称'),f?.name,60),desc=field(t('Deskripsi','说明'),f?.description,320,'textarea');
 const icon=select(t('Ikon','图标'),['📗','📘','📙','📕','✦','✎','◎','☀','❖','✿'].map(x=>[x,x]),f?.icon||'📗');
 const err=info('');err.setAttribute('role','alert');
 d.append(name.node,desc.node,bar(create('strong',t('Ikon','图标')),icon),err,btn(t('Simpan folder','保存文件夹'),()=>{
  const id=f?.id||makeId(),label=name.read(),now=Date.now();
  if(!label){name.input.focus();err.textContent=t('Masukkan nama folder.','请输入文件夹名称。');return}
  if(folders().some(x=>x.id!==id&&x.name.toLowerCase()===label.toLowerCase())){
   err.textContent=t('Nama folder ini sudah dipakai.','文件夹名称已存在。');return;
  }
  if(change(m=>{m['f:'+id]={name:label,description:desc.read(),icon:icon.value,created:f?.created||now,updated:now}})){
   activeFolder=id;term='';selected.clear();closeDialog();repaint();
  }
 },'pn-primary'));name.input.focus();
}
function deleteFolder(f){
 confirmDialog(t('Hapus folder?','删除文件夹？'),t('Kosakata dan catatan tetap tersimpan. Catatan tanpa folder akan masuk ke Kosakata saya.','保留单词和笔记。删除后没有分类的笔记会移到“我的生词”。'),()=>{
  if(change(m=>{
    delete m['f:'+f.id];
    for(const n of notes(m))if(m['n:'+n.id].folders?.includes(f.id)){
     m['n:'+n.id]={...m['n:'+n.id],updated:Date.now(),folders:n.folders};
    }
  })){activeFolder='';selected.clear();repaint()}
 });
}
// Temporary lexical suggestions become private cards only after explicit confirmation.
function saveReading(w,kind='note'){
 if(!w||!w.hanzi||!requireLogin())return;
 const existing=notes().find(n=>n.w?.hanzi===w.hanzi&&n.w.pinyin===w.pinyin&&n.w.indonesia===w.indonesia);
 if(existing)return save(existing.w,kind);
 editNote(w,null,true,kind);
}
function editNote(w,old,fromReading=false,kind='note'){
 const manual=fromReading||!w||!!old?.custom,newId=w?.id||old?.id||'own-'+makeId();
 const d=ask(old?t('Ubah catatan','编辑笔记'):t('Tambah catatan','添加笔记'));
 const choices=folders(),target=fromReading?(kind==='favorite'||kind==='flash'?kind:'inbox'):(activeFolder||'inbox');
 const checks=choices.map(f=>{
  const label=create('label',null,'pn-option'),input=create('input');
  input.type='checkbox';input.checked=old?.folders?old.folders.includes(f.id):f.id===target;
  label.append(input,document.createTextNode(f.icon+' '+f.name));return {label,input,id:f.id};
 });
 const head=field(t('Hanzi atau judul catatan','汉字或笔记标题'),w?.hanzi,120),py=field('Pinyin · 拼音',w?.pinyin,240),meaning=field(t('Arti Indonesia','印尼语释义'),w?.indonesia,300);
 if(manual)d.append(box('pn-grid',head.node,py.node),meaning.node,info(t('Untuk catatan teks, cukup isi judul dan catatan. Isikan Hanzi dan arti untuk membuat kartu.','纯文字笔记只需标题和笔记。请填写汉字和释义来制作单词卡。')));
 else d.append(create('strong',w.hanzi+'   '+w.pinyin,'pn-hanzi'),info(w.indonesia));
 const category=create('fieldset',null,'pn-categories');
 category.append(create('legend',t('Pilih satu atau beberapa folder','选择一个或多个文件夹')),...checks.map(x=>x.label));
 const text=field(t('Catatan pribadi','个人笔记'),old?.text,2000,'textarea');
 const example=field(t('Contoh kalimat Mandarin','中文例句'),old?.example,450);
 const reading=field(t('Pinyin contoh','例句拼音'),old?.reading,950);
 const translation=field(t('Terjemahan Indonesia','印尼语翻译'),old?.translation,550);
 const tip=field(t('Trik hafalan','记忆提示'),old?.tip,400);
 const tags=field(t('Tag, pisahkan dengan koma','标签，以逗号分隔'),old?.tags,240);
 const err=info('');err.setAttribute('role','alert');
 const important=create('input');important.type='checkbox';important.checked=!!old?.important;
 const label=create('label',null,'pn-option');label.append(important,document.createTextNode(t('Tandai penting','标为重点')));
 const commit=()=>{
   let id=newId,custom=null;
   if(manual){
    if(!head.read()||(!meaning.read()&&!text.read())){err.textContent=t('Isi judul dan catatan, atau Hanzi dan artinya.','请填写标题和笔记，或汉字和释义。');head.input.focus();return}
    const same=notes().find(n=>n.id!==id&&n.w?.hanzi?.trim()===head.read()&&(!py.read()||n.w.pinyin===py.read())&&((!fromReading&&!old?.custom)||n.w.indonesia===meaning.read()));
    if(same){err.textContent=t('Kata ini sudah disimpan. Edit catatan yang ada untuk menambah folder.','该词已保存，请编辑现有笔记增加分类。');return}
    custom={hanzi:head.read(),pinyin:py.read(),indonesia:meaning.read()};
   }
   const ids=checks.filter(c=>c.input.checked).map(c=>c.id);
   if(!ids.length){err.textContent=t('Pilih minimal satu folder.','请至少选择一个文件夹。');return}
   const now=Date.now();
   if(change(m=>{
    const note={folders:ids,created:old?.created||now,updated:now};
    if(custom)note.custom=custom;
    for(const [k,x] of Object.entries({text,example,reading,translation,tip,tags}))if(x.read())note[k]=x.read();
    if(important.checked)note.important=true;
    m['n:'+id]=note;
   })){
    closeDialog();selected.clear();
    alertUser('Catatan disimpan di perangkat.','笔记已保存到本机。');repaint();
   }else err.textContent=t('Gagal menyimpan. Periksa ruang perangkat.','保存失败，请检查存储空间。');
 };
 d.append(category,text.node,example.node,reading.node,translation.node,tip.node,tags.node,label,err,
  bar(btn(t('Simpan catatan','保存笔记'),commit,'pn-primary'),btn(t('Batal','取消'),closeDialog)));
}
function updateSelected(ids,target,move){
 if(!ids.length)return;
 if(change(m=>{
  for(const id of ids){
   const n=m['n:'+id];if(!n)continue;
   const dest=new Set(n.folders);
   if(move&&activeFolder)dest.delete(activeFolder);
   if(target)dest.add(target);
   m['n:'+id]={...n,updated:Date.now(),folders:dest.size?[...dest]:['inbox']};
  }
 })){
  selected.clear();closeDialog();repaint();
 }
}
function transfer(move){
 const targets=folders().filter(f=>f.id!==activeFolder);
 const d=ask(move?t('Pindahkan ke folder','移动到文件夹'):t('Salin ke folder','复制到文件夹'));
 const pick=select(t('Folder tujuan','目标文件夹'),targets.map(f=>[f.id,f.icon+' '+f.name]),targets[0]?.id);
 d.append(info(t('Kata yang sudah ada di folder tujuan tidak akan digandakan.','同一个词不会重复添加。')),pick,
  btn(t('Terapkan','确定'),()=>updateSelected([...selected],pick.value,move),'pn-primary'));
}
function erase(ids){
 confirmDialog(t('Hapus catatan terpilih?','删除所选笔记？'),t('Catatan dan contoh pribadi di semua folder akan dihapus. Riwayat latihan tetap ada.','将删除所有文件夹中的这些笔记和个人例句，保留练习记录。'),()=>{
  if(change(m=>{for(const id of ids)delete m['n:'+id]})){selected.clear();repaint()}
 });
}
function download(filename,mime,content){
 const url=URL.createObjectURL(new Blob([content],{type:mime})),link=create('a');
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportRows(rows){
 const folderList=folders();
 const table=[[t('Folder','文件夹'),'Hanzi','Pinyin',t('Arti','释义'),t('Tingkat','级别'),t('Catatan','笔记'),t('Contoh','例句'),t('Pinyin kalimat','例句拼音'),t('Terjemahan','翻译'),t('Trik','提示'),t('Tag','标签'),t('Penting','重点'),t('Dibuat','创建'),t('Diubah','更新')]];
 for(const n of rows){
  table.push([folderList.filter(f=>n.folders.includes(f.id)).map(f=>f.name).join(', '),
    n.w?.hanzi,n.w?.pinyin,n.w?.indonesia,n.w?.level,n.text,n.example,n.reading,n.translation,n.tip,n.tags,n.important?'★':'',date(n.created),date(n.updated)]);
 }
 function escape(v){
  const value=String(v??'').replaceAll('"','""');
  return '"'+(/^[\s]*[-+=@\t\r]/.test(value)?"'":"")+value+'"';
 }
 download('Tsingshan-'+today(Date.now())+'.csv','text/csv;charset=utf-8','\uFEFF'+table.map(row=>row.map(escape).join(',')).join('\r\n'));
}
function launch(words,mode,folder=activeFolder,review){
 if(!words.length)return alertUser('Tambahkan kosakata lengkap untuk berlatih.','请先添加含有释义的生词。');
 md().practice({words,mode,folder,review});
}
function notebook(host){
 const map=read(),items=notes(map),old=legacy(1),fList=folders(),now=Date.now();
 const ready=n=>stats(n.id,map,old),due=n=>ready(n).due<=now;
 const groups=[{id:'',name:t('Semua catatan','全部笔记'),icon:'▦',count:items.length},...fList];
 const current=groups.find(f=>f.id===activeFolder)||groups[0];activeFolder=current.id;
 const rows=items.filter(n=>!activeFolder||n.folders.includes(activeFolder));
 const words=rows.filter(n=>n.w?.hanzi&&n.w?.indonesia);
 const pct=words.length?Math.round(100*words.filter(n=>ready(n).mastery===3).length/words.length):0;
 const header=box('pn-heading',create('h2',t('Catatan saya','我的笔记')),bar(btn(t('+ Folder','＋ 文件夹'),()=>editFolder()),btn(t('+ Catatan','＋ 笔记'),()=>editNote(),'pn-primary')));
 const pick=select(t('Pilih folder','选择文件夹'),groups.map(f=>[f.id,f.icon+' '+f.name+' · '+f.count]),activeFolder);
 pick.onchange=()=>{activeFolder=pick.value;term='';visibleCount=40;selected.clear();repaint()};
 const custom=!!map['f:'+activeFolder];
 const head=box('pn-card',bar(pick,custom&&btn(t('Ubah','编辑'),()=>editFolder(current)),custom&&btn(t('Hapus folder','删除文件夹'),()=>deleteFolder(current),'pn-danger')));
 if(current.description)head.append(info(current.description));
 if(current.created)head.append(info(t('Dibuat ','创建于 ')+date(current.created)+t(' · Diperbarui ',' · 更新于 ')+date(current.updated)));
 const overdue=words.filter(due);
 head.append(bar(create('strong',words.length+t(' kosakata',' 个生词')),info(pct+t('% dikuasai','% 已掌握')),info(overdue.length+t(' perlu diulang',' 个待复习'))));
 const progress=create('progress');progress.max=100;progress.value=pct;progress.setAttribute('aria-label',t('Penguasaan','掌握率'));head.append(progress);
 if(words.length)head.append(bar(btn(t('Kartu hafalan','单词卡'),()=>launch(words.map(n=>n.w),'flash'),'pn-primary'),
   btn(t('Buat permainan','开始练习'),()=>launch(words.map(n=>n.w),'game')),overdue.length&&btn(t('Ulangi sekarang','立即复习'),()=>launch(overdue.map(n=>n.w),'flash',''))));
 host.append(header,head);
 if(!rows.length){
  host.append(box('pn-card',create('h3',t('Mulai dari satu kata','添加第一个生词')),info(t('Cari kata di kamus lalu simpan ke folder ini. Anda juga dapat menulis catatan sendiri.','在词典中查词并保存到此文件夹，也可新建个人笔记。')),
   bar(btn(t('Buka kamus','打开词典'),()=>md().go('home'),'pn-primary'),btn(t('Catatan manual','手动添加'),()=>editNote()))));return;
 }
 const find=create('input');find.type='search';find.placeholder=t('Cari Hanzi, arti, tag, atau catatan','搜索汉字、释义、标签或笔记');find.value=term;find.setAttribute('aria-label',find.placeholder);
 const order=select(t('Urutkan','排序'),[['recent',t('Terbaru','最新')],['created',t('Tanggal dibuat','创建时间')],['level','HSK'],['mastery',t('Belum dikuasai','掌握率升序')],['due',t('Jadwal ulang','复习时间')],['star',t('Penting','重点')]],sort);
 const bulk=bar(),list=box('pn-list'),toolbar=bar(find,order,btn(t('Unduh CSV','导出 CSV'),()=>exportRows(selected.size?rows.filter(n=>selected.has(n.id)):matches)));
 let matches=[];
 function refreshBulk(){
  const all=matches.length&&matches.every(n=>selected.has(n.id));
  bulk.replaceChildren(btn(all?t('Batal pilih','取消全选'):t('Pilih semua','全选'),()=>{
   selected=all?new Set():new Set(matches.map(n=>n.id));paint();
  }));
  if(selected.size){
   bulk.append(create('strong',selected.size+t(' dipilih',' 个已选')),btn(t('Salin','复制'),()=>transfer(false)));
   if(activeFolder){
    bulk.append(btn(t('Pindahkan','移动'),()=>transfer(true)));
    if(activeFolder!=='inbox')bulk.append(btn(t('Keluarkan','移出'),()=>updateSelected([...selected],null,true)));
   }
   bulk.append(btn(t('Hapus catatan','删除笔记'),()=>erase([...selected]),'pn-danger'));
  }
 }
 function paint(){
  list.replaceChildren();const query=term.trim().toLowerCase();
  matches=rows.filter(n=>[n.w?.hanzi,n.w?.pinyin,n.w?.indonesia,n.text,n.example,n.translation,n.tip,n.tags].join(' ').toLowerCase().includes(query));
  const comparators={recent:(a,b)=>b.updated-a.updated,created:(a,b)=>b.created-a.created,level:(a,b)=>String(a.w?.level).localeCompare(String(b.w?.level)),
   mastery:(a,b)=>ready(a).mastery-ready(b).mastery,due:(a,b)=>ready(a).due-ready(b).due,star:(a,b)=>Number(!!b.important)-Number(!!a.important)};
  matches.sort(comparators[sort]);refreshBulk();
  if(!matches.length)list.append(info(t('Tidak ada catatan yang cocok.','未找到匹配的笔记。')));
  for(const n of matches.slice(0,visibleCount)){
   const tick=create('input');tick.type='checkbox';tick.setAttribute('aria-label',t('Pilih ','选择 ')+titleOf(n.w));tick.checked=selected.has(n.id);
   tick.onchange=()=>{if(tick.checked)selected.add(n.id);else selected.delete(n.id);refreshBulk()};
   const content=box('pn-content'),w=n.w;
   const word=btn((n.important?'★ ':'')+(titleOf(w)||n.id),()=>{if(!w||w.custom)editNote(w,n);else md().open(w)},'pn-word');
   content.append(bar(word,w?.pinyin&&info(w.pinyin),w?.level&&info(w.level)));
   if(w?.indonesia)content.append(create('p',w.indonesia));
   if(n.text)content.append(create('p',n.text,'pn-text'));
   const more=create('details');
   more.append(create('summary',t('Lihat catatan','查看笔记')));
   for(const item of [n.example,n.reading,n.translation,n.tip,n.tags])if(item)more.append(create('p',item,'pn-text'));
   if(w?.indonesia)more.append(info(t('Penguasaan ','掌握度 ')+ready(n).mastery+'/3  ·  '+(due(n)?t('Siap diulang','可复习'):t('Ulangi ','复习日 ')+date(ready(n).due))));
   more.append(info(n.folders.map(id=>fList.find(f=>f.id===id)?.name).join(' · ')),bar(btn(t('Hapus catatan','删除笔记'),()=>erase([n.id]),'pn-danger')));
   content.append(more);
   list.append(box('pn-card pn-row',tick,content,btn(t('Ubah','编辑'),()=>editNote(w,n))));
  }
  if(matches.length>visibleCount)list.append(btn(t('Tampilkan lebih banyak','加载更多'),()=>{visibleCount+=40;paint()}));
 }
 find.oninput=()=>{term=find.value;selected.clear();visibleCount=40;paint()};
 order.onchange=()=>{sort=order.value;paint()};
 host.append(toolbar,bulk,list);paint();
}
function statsMap(){
 const map=read(),old=legacy(1),uid=owner();
 return id=>uid&&uid===owner()&&isLoggedIn()?stats(id,map,old):stats(id,{},{});
}
function duration(sec){
 const seconds=Math.round(number(sec));
 if(!seconds)return '—';
 if(seconds<60)return seconds+t(' detik',' 秒');
 return Math.floor(seconds/60)+t(' menit',' 分钟')+(seconds%60?' '+seconds%60+t(' detik',' 秒'):'');
}
function metric(label,value){return box('pn-card pn-metric',info(label),create('strong',value))}
function dashboard(host){
 const map=read(),s=summary(),exams=history();
 const daily=new Map();
 function dayRecord(id){
  if(!daily.has(id))daily.set(id,{id,flash:0,games:0,right:0,seconds:0,mastered:0,exams:0});
  return daily.get(id);
 }
 for(const item of entries(map,'d')){
  const dateId=item.id.split(':')[0];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateId))continue;
  const day=dayRecord(dateId);
  for(const k of ['flash','games','right','seconds','mastered'])day[k]+=number(item[k]);
 }
 for(const item of exams){
  const day=dayRecord(today(item.at));
  day.exams++;day.seconds+=number(item.seconds);
 }
 const days=[...daily.values()].sort((a,b)=>b.id.localeCompare(a.id));
 const sum=k=>days.reduce((v,d)=>v+d[k],0);
 const games=sum('games'),right=sum('right'),todayDate=new Date(Date.now());
 let streak=0;
 if(!daily.has(today(todayDate)))todayDate.setDate(todayDate.getDate()-1);
 while(daily.has(today(todayDate))){
  streak++;todayDate.setDate(todayDate.getDate()-1);
 }
 const weak=entries(map,'s').filter(x=>x.wrong&&x.mastery<3).sort((a,b)=>b.wrong-a.wrong).map(x=>wordOf(x.id,map['n:'+x.id])).filter(w=>w?.hanzi&&w?.indonesia);
 const todo=box('pn-card pn-highlight',create('h3',s.due.length?
  t('Ulangi '+s.due.length+' kata hari ini','今天有 '+s.due.length+' 个生词需要复习'):
  s.total?t('Semua pengulangan sudah selesai','已完成全部到期复习'):t('Mulai koleksi pertama Anda','创建您的生词本')));
 if(s.due.length)todo.append(info(t('Termasuk kata yang baru disimpan dan belum pernah dilatih.','包括新保存但尚未练习的单词。')));
 else if(!s.total)todo.append(info(t('Simpan kosakata dari kamus untuk membuat jadwal pengulangan.','在词典中保存单词以安排复习。')));
 todo.append(bar(s.due.length&&btn(t('Mulai review','开始复习'),()=>launch(s.due,'flash','','due'),'pn-primary'),
   weak.length&&btn(t('Latih '+weak.length+' kata yang pernah salah','复习 '+weak.length+' 个错词'),()=>launch(weak,'game','','wrong')),
   btn(t('Buka catatan','打开笔记'),()=>md().go('notes'))));
 host.append(create('h2',t('Progres belajar','个人学习中心')),todo,box('pn-grid',
  metric(t('Kosakata tersimpan','已存单词'),s.total),metric(t('Folder buatan saya','自建文件夹'),s.folders),
  metric(t('Sudah dikuasai','已掌握'),s.mastered),metric(t('Belum dikuasai','未掌握'),s.total-s.mastered),
  metric(t('Perlu diulang','待复习'),s.due.length),metric(t('Kartu dipelajari','学习卡次'),sum('flash')),
  metric(t('Akurasi permainan','游戏正确率'),games?Math.round(right*100/games)+'% · '+right+'/'+games:'—'),
  metric(t('Durasi latihan dan ujian','练习与考试时间'),duration(sum('seconds'))),metric(t('Hari berturut-turut','连续学习天数'),streak)));
 const activity=box('pn-card',create('h3',t('Aktivitas harian','每日学习记录')));
 if(!days.length)activity.append(info(t('Belum ada aktivitas. Hasil kartu, permainan, dan ujian akan muncul di sini.','暂无记录。学习单词卡、玩游戏或考试后，成绩会显示在这里。')));
 else{
  activity.append(info(t('Perubahan penguasaan dihitung setiap kali penilaian sebuah kata naik ke tingkat 3.','每次单词的掌握度提升至第 3 级时，记录一次提升。')));
  const list=box('pn-list'),more=btn(t('Lihat lebih banyak','查看更多'),()=>showDays());
  let count=0;
  function showDays(){
   for(const d of days.slice(count,count+10)){
    const details=[d.flash&&d.flash+t(' kartu',' 张卡'),d.games&&d.right+'/'+d.games+t(' jawaban benar',' 答对'),d.exams&&d.exams+t(' ujian',' 次考试'),d.mastered&&'+'+d.mastered+t(' penguasaan',' 次掌握提升')].filter(Boolean);
    list.append(box('pn-heading pn-history',create('strong',date(new Date(d.id+'T12:00:00').getTime())),info(details.join(' · ')),info(duration(d.seconds))));
   }
   count+=10;more.hidden=count>=days.length;
  }
  showDays();activity.append(list,more);
 }
 const results=box('pn-card',create('h3',t('Riwayat ujian','考试成绩记录')));
 if(!exams.length)results.append(info(t('Belum ada ujian yang diselesaikan.','暂无已完成的考试。')));
 else{
  const parts={simulation:t('Simulasi','模拟考试'),target:t('Target','专项模拟'),listening:t('Menyimak','听力'),reading:t('Membaca','阅读'),writing:t('Menulis','写作')};
  results.append(info(t('Skor otomatis hanya mencakup soal berkunci. Tulisan bebas dinilai pengajar.','仅计有标准答案的题目。自由写作由教师评阅。')));
  for(const x of exams)results.append(box('pn-heading pn-history',create('strong',x.pkg+' · '+(parts[x.part]||x.part)),info(date(x.at)),create('strong',x.total?x.correct+'/'+x.total:t('Dinilai pengajar','教师评阅'))));
 }
 host.append(activity,results);
 if(s.old.history?.length){
  const previous=create('details',null,'pn-card');previous.append(create('summary',t('Riwayat kuis kosakata','词汇测验记录')));
  for(const q of s.old.history)previous.append(box('pn-heading pn-history',create('strong',q.level||'HSK'),info(date(q.at)),create('strong',number(q.score)+'/100')));
  host.append(previous);
 }
}
function exportPersonal(){
 if(!isLoggedIn())return;
 let history=[];try{history=JSON.parse(localStorage.getItem('md:history:'+S.scope)||'[]')}catch{}
 const snapshot={version:1,history,exportedAt:new Date().toISOString(),profile:profile(),personal:read(),exam:legacy(0),vocab:legacy(1),grammar:legacy(2),radical:legacy(3)};
 download('Tsingshan-'+today(Date.now())+'.json','application/json',JSON.stringify(snapshot,null,2));
}
function safeDelete(){
 if(!isLoggedIn())return;
 const d=ask(t('Hapus akun belajar?','删除学习账号？'));
 const prompt=field(t('Ketik HAPUS untuk melanjutkan','请输入“删除”继续'),'',10);
 const status=info('');status.setAttribute('role','alert');
 const action=btn(t('Verifikasi dan hapus','验证并删除'),async()=>{
  if(!['HAPUS','删除'].includes(prompt.read())){status.textContent=t('Ketik HAPUS terlebih dahulu.','请先输入“删除”。');return}
  action.disabled=true;
  status.textContent=t('Konfirmasikan akun Google Anda.','请确认您的 Google 账号。');
  const result=await window.TsingshanAuth.deleteAccount();
  if(result.ok){closeDialog();return}
  action.disabled=false;
  const message={partial:['Data cloud telah dihapus. Penghapusan akun belum selesai. Coba lagi.','云端数据已删除。账号删除未完成，请重试。'],
    auth:['Verifikasi dibatalkan atau akun tidak sesuai.','验证已取消或账号不一致。'],
    offline:['Hubungkan kembali ke internet dan tunggu sinkronisasi.','请重新联网并等待同步。'],
    network:['Penghapusan belum terkonfirmasi. Periksa koneksi, lalu coba lagi.','未能确认删除。请检查网络并重试。']};
  status.textContent=t(...message[result.reason]);
 },'pn-danger');
 d.append(create('strong',auth().email||auth().displayName),
  info(t('Seluruh catatan, preferensi, dan progres akun ini di cloud dan perangkat ini akan dihapus permanen. Akun Google Anda tetap aktif. Ekspor data sebelum melanjutkan.','将永久删除此账号在云端和本机的笔记、偏好及学习进度。您的 Google 账号将保留。请先导出数据。')),
  info(t('Keluar dari perangkat lain terlebih dahulu, lalu bersihkan salinan lokal di perangkat tersebut.','请先在其他设备退出，并清除那些设备上的本地副本。')),
  prompt.node,status,bar(btn(t('Batal','取消'),closeDialog),action));
}
let panel,settingsPanel,syncedUser;
function syncBanner(){
 const n=create('span',statusText(),'pn-sync');n.dataset.state=statusKey;n.setAttribute('role','status');
 return bar(n,btn(t('Sinkronkan','同步'),()=>{
  const control=document.getElementById('syncBtn');
  if(control?.onclick)control.click();else md().go('account');
 }));
}
function localizeAccount(){
 const set=(selector,id,zh)=>{
  const n=document.querySelector?.(selector);
  if(n)n.textContent=t(id,zh);
 };
 set('#accountView .page-heading h2','Akun Google','Google 账号');
 set('#accountView .page-heading p','Masuk untuk menyimpan progres pada akun Anda. Belajar sebagai tamu tetap tersedia.','登录可将进度保存到个人账号，也可以继续以访客身份学习。');
 set('#googleLoginBtn','Masuk dengan Google','使用 Google 登录');
 set('#googleLogoutBtn','Keluar','退出登录');
 set('#syncBox h3','Progres antarperangkat','跨设备学习进度');
 set('#syncBtn','Sinkronkan sekarang','立即同步');
 set('#syncReload','Muat ulang progres','重新加载进度');
 const footnotes=[
  ['Catatan, preferensi, progres dan hasil ujian disinkronkan melalui Firebase. Ujian yang masih berlangsung dan riwayat pencarian hanya ada di peramban ini.','笔记、偏好、进度及考试结果会通过 Firebase 同步。进行中的考试及搜索历史仅保存在本浏览器。'],
  ['Di perangkat bersama, tunggu sinkronisasi selesai, lalu keluar. Salinan lokal dapat diakses oleh orang lain yang menggunakan peramban ini.','使用共用设备时，请等待同步完成后退出。其他使用此浏览器的人可能接触到本地副本。'],
  ['Progres selama menjadi tamu tetap ada di profil tamu.','访客期间的进度会保留在访客模式中。']
 ];
 (document.querySelectorAll?.('#accountView .status-note')||[]).forEach((n,i)=>{if(footnotes[i])n.textContent=t(...footnotes[i])});
 if(window.TSINGSHAN_PREVIEW){
  set('#accountView .page-heading h2','Akun simulasi','模拟账号');
  set('#accountView .page-heading p','Hanya untuk pengujian di Mac ini. Data bisa hilang saat simulator ditutup.','仅限本机测试。关闭模拟器后数据可能丢失。');
  set('#googleLoginBtn','Masuk akun simulasi','模拟登录');
  set('#syncBox h3','Sinkronisasi uji','模拟同步');
  set('#accountView .status-note','Data uji disinkronkan dengan simulator lokal.','测试数据仅与本机模拟器同步。');
 }
 const label=document.getElementById('authStatus');
 if(label&&['Anda sudah masuk.','已登录。','Anda menggunakan profil tamu.','您正在使用访客模式。'].includes(label.textContent))
  label.textContent=isLoggedIn()?t('Anda sudah masuk.','已登录。'):t('Anda menggunakan profil tamu.','您正在使用访客模式。');
}
function settings(host){
 localizeAccount();
 const expanded=settingsPanel?.querySelector?.('details')?.open;
 settingsHost=host;settingsPanel=box('pn');
 host.replaceChildren(settingsPanel);
 const privacy=create('details',null,'pn-card');
 privacy.open=!!expanded;
 if(window.TSINGSHAN_PREVIEW)privacy.append(create('summary',t('Privasi dan penyimpanan','隐私与存储')),info(t('Profil fiktif terhubung ke simulator di Mac ini. Jangan masukkan data pribadi.','模拟账号只连接本机服务，请勿输入个人信息。')));
 else privacy.append(create('summary',t('Privasi dan penyimpanan','隐私与存储')),
   info(t('Google memverifikasi identitas Anda melalui Firebase. Aplikasi memakai ID akun untuk memisahkan data, serta nama atau email untuk menampilkan profil. Kami tidak meminta sandi, kontak, isi email, atau berkas Google Drive.','通过 Firebase 使用 Google 验证身份。应用按账号 ID 隔离数据，使用姓名或邮箱显示个人资料。无需提供密码、联系人、邮件内容或 Google 云端硬盘文件。')),
   info(t('Catatan, preferensi dan hasil latihan disimpan di peramban ini. Setelah Anda masuk, data akun disinkronkan ke Cloud Firestore untuk digunakan di perangkat Anda. Sinkronisasi dapat tertunda saat luring.','笔记、偏好和学习记录保存在本浏览器。登录后，账号数据会同步到 Cloud Firestore，便于在您的不同设备上使用。离线时同步可能延迟。')),
   info(t('Di perangkat bersama, tunggu sinkronisasi selesai, keluar, lalu hapus data situs dari peramban. Salinan lokal dapat tetap ada setelah keluar.','共用设备上，请等待同步完成，退出后清除浏览器中的网站数据。退出后本机副本可能仍会保留。')));
 if(isLoggedIn())settingsPanel.append(info(t('Unduhan berisi salinan yang tersedia di perangkat ini. Simpan berkas di tempat aman.','下载包含当前设备上的数据副本，请妥善保存文件。')),
  bar(btn(t('Ekspor data saya · JSON','导出个人数据 · JSON'),exportPersonal),btn(t('Hapus akun belajar','删除学习账号'),safeDelete,'pn-danger')));
 else settingsPanel.append(info(t('Sebagai tamu, progres hanya tersimpan di peramban ini dan bisa hilang jika data situs dihapus.','访客进度仅保存在本浏览器，清除网站数据后会丢失。')),
  bar(...(document.getElementById('mdPreferences')?[]:[btn(t('Lanjutkan sebagai tamu','以访客身份继续'),()=>md().go('home'))])));
 settingsPanel.append(privacy);
}
function render(view,host){
 activeHost=host;viewName=view;panel=box('pn');
 host.replaceChildren(panel);
 if(!isLoggedIn()){
  panel.append(box('pn-card',create('h2',view==='progress'?t('Progres belajar','个人学习中心'):t('Catatan saya','我的笔记')),
   info(window.TSINGSHAN_PREVIEW?t('Masuk dengan profil simulasi di Mac ini.','请使用本机测试账号。'):t('Masuk untuk menyimpan catatan pribadi dan melihat kembali progres dari perangkat lain.','登录后即可保存个人笔记并查看其他设备上的学习进度。')),
   bar(btn((window.TSINGSHAN_PREVIEW?t('Masuk akun simulasi','模拟登录'):t('Masuk dengan Google','使用 Google 登录')),()=>requireLogin({view}),'pn-primary'),btn(t('Lanjutkan sebagai tamu','以访客身份继续'),()=>md().go('home')))));
  return;
 }
 panel.append(syncBanner());
 if(view==='notes')notebook(panel);else dashboard(panel);
}
function repaint(){
 if(panel?.parentElement===activeHost&&activeHost)render(viewName,activeHost);
 if(settingsPanel?.parentElement===settingsHost&&settingsHost&&!window.MD?.route)settings(settingsHost);
}
function refresh(){
 if(!appReady)return;
 const prefs=validPrefs(read().profile),raw=JSON.stringify(prefs);
 if(raw!==lastPrefs&&raw!=='{}'){
  lastPrefs=raw;emit('personalpreferences',prefs);
 }
 repaint();emit('personalchange');
}
function authChanged(){
 closeDialog();cache=null;selected.clear();activeFolder='';term='';lastPrefs='';syncedUser=null;
 syncStatus('waiting');refresh();
}
function connected(ok){
 if(!ok||!isLoggedIn())return;
 syncedUser=owner();
 if(!appReady)return;
 if(!read().profile){
  const root=document.documentElement;
  const initial=validPrefs({lang:root?.lang?.startsWith('zh')?'zh':'id',theme:root?.dataset?.theme||'light',dir:md()?.direction?.()||'zh-id'});
  change(m=>{m.profile={created:Date.now(),...initial}});
 }
 refresh();continueAction();
}
function init(){
 appReady=true;
 if(syncedUser&&syncedUser===owner())connected(true);
 else refresh();
}
window.Personal={init,authChanged,refresh,connected,syncStatus,settings,cancelLogin,render,save,saveReading,isLoggedIn,profile,preferences,requireLogin,folders,stats,statsMap,record,recordExam};
})();
