/* Exercises reference dictionary IDs. Only the active run lives here, in memory.
   Personal owns login, scheduling, account isolation and progress persistence. */
(function () {
'use strict';
const md=()=>window.MD, profile=()=>window.Personal;
const t=(id,zh)=>md().t(id,zh);
const modes={
 meaning:['Tebak arti','猜印尼语释义'], hanzi:['Tebak Hanzi','猜汉字'],
 pair:['Pasangkan kata','词义配对'], pinyin:['Pilih pinyin','选拼音'],
 order:['Susun ulang kalimat','还原例句'], blank:['Isi kata yang hilang','选词填空'],
 listen:['Dengarkan dan tebak','听音选词'], syn:['Sinonim dalam konteks','语境近义词'],
 ant:['Antonim dalam konteks','语境反义词'], compare:['Bedakan kata serupa','近义词辨析'],
 radical:['Tebak radikal','猜部首'], grammar:['Lengkapi pola kalimat','补全句型'],
 flash:['Kartu hafalan','单词卡'], daily:['Tantangan hari ini','每日挑战'],
 mix:['Latihan campuran','综合练习'], wrong:['Ulangi kesalahan','错词强化']
};
const directions={
 'zh-id':['Hanzi → Arti Indonesia','汉字 → 印尼语'], 'id-zh':['Arti Indonesia → Hanzi','印尼语 → 汉字'],
 'zh-py':['Hanzi → Pinyin','汉字 → 拼音'], 'py-zh':['Pinyin → Hanzi','拼音 → 汉字'],
 'audio-zh':['Audio Mandarin → Hanzi','中文听音 → 汉字'], 'audio-id':['Audio Mandarin → Arti','中文听音 → 印尼语'],
 'id-audio':['Audio Indonesia → Hanzi','印尼语听音 → 汉字'],
 'sent-id':['Contoh Mandarin → Terjemahan','中文例句 → 印尼语翻译'], 'sent-zh':['Contoh Indonesia → Mandarin','印尼语例句 → 中文翻译']
};
const label=(map,k)=>t(...map[k]);
const unique=xs=>[...new Set(xs)];
const ary=x=>Array.isArray(x)?x:[];
const usable=x=>typeof x==='string'&&x.trim()&&!/^(?:[-—?]+|belum (?:ada|tersedia)|perlu (?:ditinjau|validasi))/i.test(x);
const valid=w=>w?.id&&!w.review&&usable(w.hanzi)&&usable(w.indonesia);
const entries=(xs,review=false)=>[...new Map(ary(xs).filter(w=>valid(w)||review&&w?.review&&w?.id&&usable(w.hanzi)&&usable(w.indonesia)).map(w=>[w.id,w])).values()];
const example=w=>ary(w.uses).find(x=>usable(x.hanzi)&&usable(x.indonesia));
const narrow=w=>w.indonesia.split(/[;；]/)[0].trim();
const related=(w,kind)=>ary(w.related).find(x=>(kind==='syn'?/sinonim|近义/i:/antonim|反义/i).test(x.jenis)
  &&usable(x.kata)&&x.kata!==w.hanzi&&x.hanzi?.includes(x.kata)&&usable(x.indonesia)&&usable(x.catatan));
const radicals=w=>[...w.hanzi].flatMap(c=>{
 const r=md().chars?.[c]?.radical;
 return typeof r==='string'&&[...r].length===1&&/\p{Script=Han}/u.test(r)?[{c,r}]:[];
});
const norm=x=>String(x||'').normalize('NFC').toLocaleLowerCase().replace(/[\s\p{P}]/gu,'');
function shuffled(a,rand=Math.random){
 const xs=a.slice();
 for(let i=xs.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]}
 return xs;
}
function byDay(date=new Date()){
 let seed=date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate();
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
// Ordered chunks correspond by meaning. Source order is shown, then hidden.
// Assessment asks for recall of this wording, allowing other natural orders in speech.
const structures=[
 ['爱','我|爱|妈妈','Saya|menyayangi|Ibu','Wǒ ài māma.','SVO', '被','把','比'],
 ['是','她|是|医生','Dia|adalah|dokter','Tā shì yīshēng.','COP','在','有','吗'],
 ['有','他|有|两本书','Dia|punya|dua buku','Tā yǒu liǎng běn shū.','SVO','很','是','会'],
 ['在','我|在|家','Saya|di|rumah','Wǒ zài jiā.','LOC','很','跟','把'],
 ['想','我|想|喝水','Saya|ingin|minum air','Wǒ xiǎng hē shuǐ.','MOD','是','把','的'],
 ['正在','妹妹|正在|画画','Adik perempuan saya|sedang|menggambar','Mèimei zhèngzài huàhuà.','ADV','吗','过','把'],
 ['已经','我们|已经|到了','Kami|sudah|tiba','Wǒmen yǐjīng dào le.','ADV','吗','而且','被'],
 ['因为','因为|下雨|所以|我们没出门','Karena|hujan,|akhirnya|kami tidak keluar','Yīnwèi xià yǔ, suǒyǐ wǒmen méi chūmén.','CAUSE','尽管','但是','而且'],
 ['虽然','虽然|很累|但是|他没休息','Meski|sangat lelah,|dia tetap|tidak beristirahat','Suīrán hěn lèi, dànshì tā méi xiūxi.','CONCESSION','由于','于是','宁可'],
 ['必须','你|必须|戴头盔','Kamu|harus|memakai helm','Nǐ bìxū dài tóukuī.','MOD','必需','之所以','否则'],
 ['才','他九点|才|起床','Pukul sembilan dia|baru|bangun','Tā jiǔ diǎn cái qǐchuáng.','ADV','被','把','的'],
 ['了解','她|了解|当地文化','Dia|memahami|budaya setempat','Tā liǎojiě dāngdì wénhuà.','SVO','只要','但是','以及'],
 ['发现','我|发现了|一个错误','Saya|menemukan|sebuah kesalahan','Wǒ fāxiàn le yí ge cuòwù.','SVO','发明','竟然','为何'],
 ['只要','只要|你同意|我就|去','Asalkan|kamu setuju,|saya akan|pergi','Zhǐyào nǐ tóngyì, wǒ jiù qù.','COND','但是','越','还是'],
 ['即使','即使|下雨|我也|要去','Sekalipun|hujan,|saya tetap|akan pergi','Jíshǐ xià yǔ, wǒ yě yào qù.','COND','之所以','然后','于是'],
 ['适合','这份工作|适合|你','Pekerjaan ini|cocok untuk|kamu','Zhè fèn gōngzuò shìhé nǐ.','SVO','合适','按照','却'],
 ['逐渐','天气|逐渐|变暖了','Cuaca|perlahan-lahan|menghangat','Tiānqì zhújiàn biàn nuǎn le.','ADV','而且','只要','所以'],
 ['反而','他|反而|笑了','Dia|malah|tertawa','Tā fǎn’ér xiào le.','ADV','关于','之所以','把'],
 ['发明','他|发明了|这台机器','Dia|menciptakan|mesin ini','Tā fāmíng le zhè tái jīqì.','SVO','关于','因此','即便'],
 ['即便','即便|失败|我也|会继续','Sekalipun|gagal,|saya tetap|akan melanjutkan','Jíbiàn shībài, wǒ yě huì jìxù.','COND','接着','而且','于是'],
 ['并非','事情|并非|如此','Keadaannya|tidaklah|demikian','Shìqing bìngfēi rúcǐ.','ADV','从而','却','对于'],
 ['辜负','他|辜负了|大家的期望','Dia|mengecewakan|semua orang yang menaruh harapan','Tā gūfù le dàjiā de qīwàng.','SVO','不过','但是','已经'],
 ['截至','截至|昨天|已有百人报名','Hingga|kemarin,|seratus orang sudah mendaftar','Jiézhì zuótiān, yǐ yǒu bǎi rén bàomíng.','TIME','截止','结局','从而']
];
const patterns={
 SVO:['Subjek|Predikat|Objek','主语|谓语|宾语','Pelaku mendahului tindakan, lalu objeknya. Ingat siapa melakukan apa.','先说谁，再说做什么，最后说动作对象。'],
 LOC:['Subjek|Penanda letak|Lokasi','主语|地点标记|地点','Letak disebut setelah 在. Ingat siapa berada di mana.','在后接地点。记住“谁在哪里”。'],
 COP:['Subjek|Penghubung|Identitas','主语|系词|身份','是 menghubungkan subjek dan identitasnya. Ingat siapa adalah siapa.','是连接主语与身份。记住“谁是谁”。'],
 ADV:['Subjek dan konteks|Keterangan|Predikat','主语及背景|状语|谓语','Keterangan berada di depan bagian yang diterangkan. Cari predikatnya dahulu.','状语放在所修饰的成分前，先找谓语。'],
 MOD:['Subjek|Modalitas|Tindakan','主语|能愿动词|动作','Kehendak atau keharusan mendahului tindakan. Ingat niat, lalu aksi.','意愿或要求放在动作之前，先想再做。'],
 CAUSE:['Penghubung sebab|Sebab|Penghubung hasil|Hasil','原因标记|原因|结果标记|结果','因为 menandai alasan. 所以 mengantar akibatnya. Ingat sebab lalu akibat.','因为引出原因，所以引出结果。先因后果。'],
 CONCESSION:['Penghubung|Keadaan|Penanda kontras|Hasil tak terduga','让步标记|情况|转折标记|意外结果','虽然 mengantar keadaan awal. 但是 mengantar hasil yang berlawanan dengan dugaan.','虽然引出情况，但是引出与预期不同的结果。'],
 COND:['Penghubung|Syarat|Subjek dan keterangan|Tindakan','连词|条件|主语和状语|动作','Pasangkan 只要 dengan 就 untuk syarat cukup, atau 即便 dan 即使 dengan 也 untuk hasil yang tetap sama.','只要和就搭配表示充分条件。即便或即使和也搭配表示结果不变。'],
 TIME:['Batas waktu|Waktu|Peristiwa','时间标记|时间|事件','Letakkan waktu setelah 截至 lalu nyatakan hasil hingga saat itu.','截至后直接接时间，再说明到该时间为止的结果。']
};
const structureByWord=new Map(structures.map(([key,z,i,py,rule,...other])=>[key,{z:z.split('|'),i:i.split('|'),py,rule,other}]));
const comparisons=[
 ['是','在','我___学生。','Saya seorang pelajar.','是 diikuti identitas. 在 menunjukkan tempat.','是后接身份，在后接地点。'],
 ['二','两','这里有___个人。','Di sini ada dua orang.','Gunakan 两 sebelum 个 untuk jumlah dua orang. 二 biasanya dipakai untuk urutan dan angka.','个前数人数通常用两，二常用于序数和数字。',1],
 ['又','再','我明天___来。','Saya datang lagi besok.','再 mengantar pengulangan yang belum terjadi. 又 sering merujuk pada pengulangan yang sudah terjadi.','再用于尚未发生的重复动作，又常表示已经发生的重复动作。',1],
 ['还是','或者','你喝茶___喝咖啡？','Kamu mau minum teh atau kopi?','Pertanyaan yang meminta pilihan lazim memakai 还是. 或者 lazim untuk pernyataan pilihan.','选择疑问句通常用还是，陈述选择时常用或者。'],
 ['必须','必需','你___按时到。','Kamu harus tiba tepat waktu.','必须 di depan tindakan berarti harus. 必需 berarti diperlukan dan sering menerangkan benda.','必须在动作前表示一定要做，必需表示不可缺少。'],
 ['以为','认为','我还___你走了呢！','Kukira kamu sudah pergi!','还以为…呢 menandai dugaan awal yang ternyata keliru. 认为 menyatakan penilaian secara netral.','还以为…呢表示原来的想法有误，认为是中性的判断。'],
 ['合适','适合','这件衣服很___。','Baju ini sangat cocok.','合适 adalah sifat. 适合 biasanya diikuti orang atau tujuan yang sesuai.','合适是形容词，适合后通常接人或用途。'],
 ['适合','合适','这件衣服很___你。','Baju ini sangat cocok untukmu.','适合 menerima objek 你. 合适 sebagai sifat tidak langsung diikuti objek ini.','适合可带宾语你，形容词合适不直接带这个宾语。'],
 ['发现','发明','他们___了一种新工具。','Mereka menciptakan alat jenis baru.','发明 berarti menciptakan sesuatu. 发现 berarti menyadari keberadaan sesuatu.','发明指创造新事物，发现指认识到已有事物。',1],
 ['截止','截至','报名明天___。','Pendaftaran berakhir besok.','截止 adalah predikat berakhir. 截至 diikuti batas waktunya.','截止作谓语表示结束，截至后接时间点。'],
 ['反而','反正','他没生气，___笑了。','Dia tidak marah, malah tertawa.','反而 menunjukkan hasil di luar dugaan. 反正 berarti bagaimanapun juga.','反而表示结果出乎意料，反正表示无论如何。'],
 ['权利','权力','人人都有受教育的___。','Setiap orang berhak mendapat pendidikan.','权利 berarti hak yang dimiliki seseorang. 权力 berarti wewenang atau kekuasaan.','权利指依法享有的权益，权力指支配或管理的力量。'],
 ['登陆','登录','请先___你的账号。','Silakan masuk ke akunmu dulu.','登录 dipakai untuk masuk ke sistem. 登陆 berarti mendarat.','进入系统用登录，从海上到陆地用登陆。',1]
];
const comparisonByWord=new Map(comparisons.map(([a,b,z,i,ex,zh,n=0])=>[[a,b][n],{opts:[a,b],z,i,ex,zh}]));

function eligible(w,mode,dir){
 if(!valid(w)&&!(mode==='flash'&&w?.review&&w.id&&usable(w.hanzi)&&usable(w.indonesia)))return false;
 if(mode==='flash')return dir.startsWith('sent')?!!example(w):dir.includes('py')?!!usable(w.pinyin):true;
 if(mode==='grammar'||mode==='order')return structureByWord.has(w.hanzi);
 if(mode==='compare')return comparisonByWord.has(w.hanzi);
 if(mode==='syn'||mode==='ant')return !!related(w,mode);
 if(mode==='radical')return radicals(w).length>0;
 if(mode==='blank')return !!example(w)?.hanzi.includes(w.hanzi);
 if(mode==='pinyin')return !!usable(w.pinyin);
 return true;
}
function deck(source,config,stat=()=>({})){
 const {mode,dir,level,weak,random,count,due}=config;
 const now=Date.now(),daily=mode==='daily',predicate=w=>level==='all'||w.level===level||w.levels?.includes(level);
 let available=entries(source,mode==='flash').filter(w=>predicate(w)&&eligible(w,mode,dir));
 if(random||daily)available=shuffled(available,daily?byDay():Math.random);
 if(mode==='wrong'||weak||due){
  let rows=available.map(w=>({w,s:stat(w.id)||{}}));
  if(mode==='wrong')rows=rows.filter(r=>r.s.wrong>0).sort((a,b)=>b.s.wrong-a.s.wrong);
  if(due)rows=rows.filter(r=>r.s.due<=now);
  if(weak&&!daily&&mode!=='wrong'){
   const rank=s=>s.due&&s.due<=now?-5:(s.due>now?5:0)+(s.mastery||0);
   rows.sort((a,b)=>rank(a.s)-rank(b.s)||(b.s.wrong||0)-(a.s.wrong||0));
  }
  available=rows.map(r=>r.w);
 }
 return available.slice(0,Number(count)||available.length);
}
const row=(...c)=>el('div','tr-row',...c);
const h=(s)=>el('h3','tr-heading',s);
const hint=(s)=>el('p','tr-note',s);
function el(tag,cls,...children){
 const n=document.createElement(tag);if(cls)n.className=cls;
 for(const x of children.flat())if(x!==null&&x!==undefined&&x!==false)n.append(x);
 return n;
}
function button(s,fn,cls=''){
 const b=el('button','tr-button '+cls,s);
 b.type='button';b.addEventListener('click',()=>{if(b.isConnected!==false&&!b.disabled)fn(b)});return b;
}
function select(s,items,value,fn){
 const n=el('select');
 for(const [id,label] of items){const o=el('option','',label);o.value=id;n.append(o)}
 n.value=String(value);n.addEventListener('change',()=>fn(n.value));
 return el('label','tr-field',s,n);
}
function check(s,value,fn){
 const n=el('input');n.type='checkbox';n.checked=value;n.addEventListener('change',()=>fn(n.checked));
 return el('label','tr-check',n,s);
}
function readText(s,id=false){md().speak(s,id?'id-ID':'zh-CN')}
function play(s,id=false){return button('▷ '+(id?t('Dengar Indonesia','听印尼语'):t('Dengar Mandarin','听中文')),()=>readText(s,id))}
function context(w,cfg){
 const ex=example(w),cn=cfg.dir!=='id-zh';
 return el('div','tr-examples',h(w.hanzi+' · '+w.indonesia),cfg.py&&w.pinyin&&hint(w.pinyin),
  ex&&el('div','tr-eg',el('div','',cn?ex.hanzi:ex.indonesia),cfg.py&&ex.pinyin&&hint(ex.pinyin),el('div','',cn?ex.indonesia:ex.hanzi)),
  row(button(t('Detail kata','查看词语'),()=>md().open(w)),cfg.audio&&play(w.hanzi),cfg.audio&&play(narrow(w),true)));
}
function target(w,k){
 const ex=example(w);
 const prompts={'zh-id':w.hanzi,'id-zh':w.indonesia,'zh-py':w.hanzi,'py-zh':w.pinyin,'sent-id':ex?.hanzi,'sent-zh':ex?.indonesia};
 const answers={'zh-id':w.indonesia,'id-zh':w.hanzi,'zh-py':w.pinyin,'py-zh':w.hanzi,'audio-zh':w.hanzi,'audio-id':w.indonesia,'id-audio':w.hanzi,'sent-id':ex?.indonesia,'sent-zh':ex?.hanzi};
 return {front:prompts[k],back:answers[k]};
}
// Distractors never reuse a known translation, spelling, relation or identical pronunciation.
function distinct(a,b){
 if(a.id===b.id||a.hanzi===b.hanzi||norm(a.indonesia)===norm(b.indonesia))return false;
 if(a.pinyin&&b.pinyin&&norm(a.pinyin)===norm(b.pinyin))return false;
 if([a,b].some((w,i)=>ary(w.related).some(r=>r.kata===(i?a:b).hanzi&&/sinonim|近义/i.test(r.jenis))))return false;
 const aa=a.indonesia.split(/[;；,、/]/).map(norm),bb=b.indonesia.split(/[;；,、/]/).map(norm);
 return !aa.some(k=>k&&bb.includes(k));
}
function choose(w,pool,n,accept=()=>true){
 const arr=[w];
 for(let i=0,start=Math.floor(Math.random()*pool.length);i<pool.length&&arr.length<n;i++){
  const v=pool[(start+i)%pool.length];
  if(accept(v)&&arr.every(x=>distinct(v,x)))arr.push(v);
 }
 return arr;
}
function question(w,kind,cfg,pool){
 const zh=cfg.dir!=='id-zh',z=w.hanzi,i=w.indonesia,n=cfg.difficulty;
 const q={kind,w,head:label(modes,kind),prompt:zh?z:i,answer:zh?i:z,choices:[],hint:'',explanation:''};
 const other=choose(w,pool,n,x=>kind!=='pinyin'||usable(x.pinyin));
 let field=zh?'indonesia':'hanzi';
 switch(kind){
 case 'meaning': q.prompt=z;q.answer=i;field='indonesia';break;
 case 'hanzi': q.prompt=i;q.answer=z;field='hanzi';break;
 case 'pinyin':q.answer=w.pinyin;field='pinyin';break;
 case 'pair':q.set=other;break;
 case 'listen':q.audio=zh?z:narrow(w); q.prompt='';break;
 case 'blank':{
  const ex=example(w);
  q.prompt=ex.hanzi.replaceAll(z,'___');q.hint=ex.indonesia;q.answer=z;
  q.head=t('Lengkapi contoh sesuai terjemahan','按译文补全例句');
  field='hanzi';break;
 }
 case 'ant':case 'syn':{
  const r=related(w,kind);
  q.answer=r.kata;q.prompt=zh?z:z+' · '+i;
  q.hint=r.hanzi.replaceAll(r.kata,'___')+'\n'+r.indonesia;
  q.explanation=r.kata+' · '+r.catatan+'\n'+r.hanzi+(cfg.py&&r.pinyin?'\n'+r.pinyin:'')+'\n'+r.indonesia;
  const skip=new Set([z,r.kata,...ary(w.related).map(x=>x.kata)]);
  const rel=pool.find(x=>x.hanzi===r.kata);
  q.choices=[q.answer,...choose(w,pool,n,x=>!skip.has(x.hanzi)&&(!rel||distinct(rel,x))).slice(1).map(x=>x.hanzi)];
  break;
 }
 case 'radical':{
  const {r,c}=radicals(w)[0];q.answer=r;q.prompt=c;
  q.hint=t('Pilih bentuk radikal yang tampak pada karakter ini.','请选择该字中实际使用的部首字形。')+'\n'+(z===c?i:z+' · '+i);
  q.choices=[r,...shuffled(['水','火','人','心','手','口','木','土','金','日','女','言','竹','虫','目','山'].filter(a=>a!==r&&a!==md().chars?.[c]?.kangxi)).slice(0,n-1)];
  q.explanation=t('Radikal untuk '+c+' adalah '+r+'.','汉字 '+c+' 的部首是 '+r+'。');break;
 }
 case 'compare':{
  const c=comparisonByWord.get(z);
  q.prompt=c.z;q.hint=c.i;q.answer=z;q.choices=c.opts;q.explanation=t(c.ex,c.zh);break;
 }
 case 'grammar':case 'order':{
  const s=structureByWord.get(z);
  const [id,cn,why,reason]=patterns[s.rule];
  const grouped=t(id,cn).split('|');
  const han=s.z.map((item,k)=>item+(k===1&&['CAUSE','CONCESSION','COND','TIME'].includes(s.rule)?'，':'')).join('')+'。',tr=s.i.join(' ')+'.';
  q.explanation=grouped.join(' + ')+'\n'+grouped.map((g,k)=>s.z[k]+' · '+s.i[k]+' — '+g).join('\n')+'\n'+t(why,reason)+'\n'+han+(cfg.py?'\n'+s.py:'')+'\n'+tr;
  if(kind==='grammar'){
   q.prompt=han.replace(z,'___');q.hint=tr;q.answer=z;q.choices=[z,...s.other.slice(0,n-1)];
  }else{
   q.tokens=zh?s.z:s.i;q.prompt=zh?tr:han;q.answer=q.tokens.join(zh?'':' ');
  }
  break;
 }
 }
 if(!zh&&['grammar','compare','blank'].includes(kind))[q.prompt,q.hint]=[q.hint,q.prompt];
 if(!q.choices.length)q.choices=other.map(o=>o[field]);
 q.choices=shuffled(unique(q.choices));
 if(cfg.py&&q.prompt===z&&kind!=='pinyin'&&w.pinyin)q.hint=w.pinyin+(q.hint?'\n'+q.hint:'');
 return q;
}
const logged=()=>!!profile()?.isLoggedIn();
let current;
function stop(){
 if(current){
  clearInterval(current.clock);
  current.stopped=true;
  if(current.private)current.root?.replaceChildren();
  current=null;
 }
}
function render(host,opts={}){
 stop();
 const isFlash=opts.mode==='flash',loggedIn=logged();
 if((opts.folder||opts.review||opts.words?.some(x=>x.custom))&&!loggedIn){
  host.replaceChildren(hint(t('Masuk untuk membuka latihan pribadi.','请先登录，以使用个人练习。')),
   button(t('Masuk dengan Google','使用 Google 登录'),()=>profile().requireLogin(opts)),
   button(t('Latihan umum','公开练习'),()=>render(host,{mode:opts.mode})));
  return;
 }
 const sourceId=opts.folder?'folder:'+opts.folder:opts.words?.length?'selection':'all';
 const defaultDir=md().direction?.()==='id-zh'?'id-zh':'zh-id';
 const cfg={mode:isFlash?'flash':opts.review==='wrong'?'wrong':'mix',level:'all',dir:defaultDir,sourceId,count:sourceId==='all'?10:0,random:true,weak:loggedIn,py:true,audio:true,difficulty:4,time:0,due:opts.review==='due'};
 const root=el('section','tr-learn'),state=current={root,private:loggedIn};
 host.replaceChildren(root);
 function show(...contents){
  if(state.stopped)return;
  root.replaceChildren(...contents.filter(Boolean));
  if(root.getBoundingClientRect?.().top<0)root.scrollIntoView({block:'start'});
 }
 const general=entries(md().words());
 const sources=new Map([['all',{name:t('Kamus umum','公共词库'),words:entries(md().words(),true)}]]);
 if(opts.words?.length)sources.set('selection',{name:t('Kata pilihan','所选词语'),words:entries(opts.words,true)});
 if(loggedIn)for(const f of profile().folders())sources.set('folder:'+f.id,{name:f.name,words:entries(f.words,true)});
 const status=el('p','tr-note');status.setAttribute('role','status');
 const source=()=>sources.get(cfg.sourceId)?.words||[];
 const stats=()=>logged()?profile().statsMap?.()||profile().stats:()=>({});
 const welcome=t('Masuk untuk mengulang dari folder dan menyimpan progres.','登录后即可按文件夹练习并保存进度。');
 function setup(){
  clearInterval(state.clock);
  const flash=cfg.mode==='flash',audioMode=cfg.mode==='listen'||cfg.dir.includes('audio');
  if(audioMode)cfg.audio=true;
  const changeDir=k=>{cfg.dir=k;setup()};
  const changeKind=k=>{
   const before=cfg.mode;
   cfg.mode=k;
   if(k==='meaning')cfg.dir='zh-id';
   else if(k==='hanzi')cfg.dir='id-zh';
   else if(before==='flash'||k==='flash')cfg.dir=defaultDir;
   setup();
  };
  const src=select(t('Sumber','词库'),[...sources].map(([key,f])=>[key,f.name+' ('+f.words.length+')']),cfg.sourceId,v=>{cfg.sourceId=v;cfg.level='all';setup()});
  const levels=unique(source().flatMap(w=>[w.level,...ary(w.levels)]).filter(Boolean)).sort();
  const level=select(t('Kelompok kosakata','词汇分组'),[['all',t('Semua tingkat','全部级别')],...levels.map(v=>[v,v==='Tambahan'?t('Tambahan','补充词'):v.replace(/^HSK/,'HSK ')])],cfg.level,v=>{cfg.level=v;setup()});
  const type=select(t('Jenis latihan','练习类型'),Object.keys(modes).map(k=>[k,label(modes,k)]),cfg.mode,changeKind);
  const dir=select(t('Arah belajar','学习方向'),(flash?Object.keys(directions):['zh-id','id-zh']).map(k=>[k,label(directions,k)]),cfg.dir,d=>{
   if(['meaning','hanzi'].includes(cfg.mode))cfg.mode=d==='zh-id'?'meaning':'hanzi';
   changeDir(d);
  });
  const count=select(t('Jumlah','数量'),[5,10,20,50,0].map(n=>[n,n||t('Semua','全部')]),cfg.count,v=>{cfg.count=+v;setup()});
  const diff=select(t('Tingkat kesulitan','难度'),[[2,t('Mudah · 2 pilihan','简单 · 2 项')],[4,t('Sedang · 4 pilihan','一般 · 4 项')],[6,t('Sulit · 6 pilihan','困难 · 6 项')]],cfg.difficulty,v=>cfg.difficulty=+v);
  const time=select(t('Durasi','时长'),[0,1,3,5,10,15,30].map(n=>[n,n?n+t(' menit',' 分钟'):t('Tanpa batas','不限时')]),cfg.time,v=>cfg.time=+v);
  const optsRow=el('div','tr-options',
   check(t('Pinyin','拼音'),cfg.py,v=>cfg.py=v),
   !audioMode&&check(t('Audio','语音'),cfg.audio,v=>cfg.audio=v),
   cfg.mode!=='daily'&&check(t('Acak soal','随机顺序'),cfg.random,v=>cfg.random=v),
   loggedIn&&cfg.mode!=='daily'&&check(t('Dahulukan kata sulit','优先难词'),cfg.weak,v=>cfg.weak=v),
   loggedIn&&check(t('Jatuh tempo & baru','到期和新词'),cfg.due,v=>{cfg.due=v;setup()}));
  const len=deck(source(),{...cfg,random:false,weak:false,count:0},(cfg.due||cfg.mode==='wrong')?stats():()=>({})).length;
  const loginFirst=cfg.mode==='wrong'&&!loggedIn;
  status.textContent=loginFirst?t('Masuk untuk berlatih dari riwayat kesalahan.','登录后即可使用错词记录。'):
   !len?t('Belum ada kata yang cocok. Coba ganti kelompok, folder, atau jenis latihan.','没有符合条件的词语，请更换级别、词库或练习类型。'):
   t('Tersedia ','可用 ')+len+t(' kata · sesi ini ',' 词 · 本轮 ')+Math.min(len,cfg.count||len)+t(' kata sasaran',' 个目标词');
  if(source().some(w=>w.review&&(cfg.level==='all'||w.levels?.includes(cfg.level))))status.textContent+=flash?t(' · Arti bertanda masih ditinjau.',' · 标记词的释义待核对。'):t(' · Kata yang masih ditinjau hanya tersedia di kartu hafalan.',' · 待核对的词仅限单词卡。');
  const start=button(loginFirst?t('Masuk dengan Google','使用 Google 登录'):t('Mulai latihan','开始练习'),()=>loginFirst?profile().requireLogin({...opts,mode:'game',review:'wrong'}):begin(),'tr-primary');
  start.disabled=!len&&!loginFirst;
  const info=flash?t('Buka jawaban, lalu nilai sendiri hafalanmu.','翻开答案后，评估掌握程度。'):
   cfg.mode==='daily'?t('Pilihan kata berganti setiap hari.','每日更新挑战词语。'):
   ['grammar','order','compare'].includes(cfg.mode)?t('Hanya kata dengan pola latihan khusus yang tersedia.','仅使用有配套练习的词语。'):
   t('Soal mengikuti sumber pilihan. Pilihan pengecoh dapat berasal dari kamus umum.','目标词来自所选词库，干扰项可能来自公共词库。');
  show(el('header','tr-top',el('div','',el('h2','tr-heading',flash?t('Kartu hafalan','单词卡'):t('Permainan kosakata','词汇游戏')),hint(info)),
    button(flash?t('Permainan','学习游戏'):t('Kartu hafalan','单词卡'),()=>changeKind(flash?'mix':'flash'))),
   el('div','tr-box',el('div','tr-grid',src,level,type,dir,count,!flash&&diff,time),optsRow,
    t('id','zh')==='zh'&&hint('HSK 仅用于中文词汇分组，并非印尼语水平等级。'),
    el('div','tr-foot',status,start)),
   !loggedIn&&row(hint(welcome),button(t('Masuk','登录'),()=>profile()?.requireLogin(opts))),
   !flash&&row(button(t('Pencocokan klasik','经典配对'),()=>md().go('matching'))));
 }

 function begin(retry){
  clearInterval(state.clock);
  const stat=stats(),cards=retry||deck(source(),cfg,stat);
  if(!cards.length){setup();return}
  const pool=general.filter(w=>cfg.level==='all'||w.level===cfg.level||w.levels?.includes(cfg.level));
  const choices=pool.length>12?pool:entries([...source(),...general]);
  const flash=cfg.mode==='flash';
  const history=[],counter=el('strong'),timer=el('span','tr-label'),points=el('span','tr-label');
  const progress=el('progress');progress.max=cards.length;
  const body=el('div','tr-body');
  const top=el('header','tr-top',counter,row(points,timer)),restart=button(t('Atur ulang','重新设置'),setup);
  const deadline=cfg.time?Date.now()+cfg.time*60000:0;
  let finished=false,started=Date.now(),index=0,score=0;
  const pct=()=>history.length?Math.round(100*score/history.length):0;
  const bar=()=>{
   progress.value=index;
   points.textContent=score+' / '+history.length+' · '+pct()+'%';
   counter.textContent=label(modes,cfg.mode)+' · '+(index+1)+' / '+cards.length;
  };
  show(top,progress,body,row(restart,button(t('Akhiri','结束练习'),()=>finish(false))));
  function tick(){
   if(state.stopped||finished)return false;
   if(state.private!==logged()){stop();return false}
   if(!deadline){timer.hidden=true;return true}
   const s=Math.ceil((deadline-Date.now())/1000);
   if(s<=0){finish(true);return false}
   timer.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
   return true;
  }
  function log(w,correct,given,answer,rating){
   const duration=Math.max(0,(Date.now()-started)/1000);
   started=Date.now();
   history.push({w,correct,given,answer,rating});if(correct)score++;
   if(logged())profile().record(w.id,{correct,rating,duration,mode:flash?'flash':'game'});
   bar();
  }
  function finish(time){
   if(finished||state.stopped)return;
   finished=true;clearInterval(state.clock);
   const errors=history.filter(r=>!r.correct);
   const box=el('div','tr-box',h(time?t('Waktu habis','时间到'):t('Hasil latihan','练习结果')),
    el('strong','tr-total',score+' / '+history.length+' · '+pct()+'%'),
    hint(flash?t('Hampir hafal dan Sudah hafal dihitung sebagai benar.','后两个等级计为答对。'):t('Akurasi dihitung dari soal yang dijawab.','正确率以已答题数计算。')),
    row(button(t('Ulangi latihan','重新练习'),()=>begin(),'tr-primary'),
     errors.length&&errors.length>0?button(t('Ulangi kesalahan','重练错词'),()=>begin(entries(errors.map(x=>x.w)))):null,
     button(t('Ubah pengaturan','更改设置'),setup)));
   const list=el('div','tr-list'),paging=el('div','tr-row');
   let page=0;
   function review(){
    const prev=button(t('Sebelumnya','上一页'),()=>{page--;review()}),next=button(t('Berikutnya','下一页'),()=>{page++;review()});
    prev.disabled=!page;next.disabled=(page+1)*15>=history.length;
    list.replaceChildren(...history.slice(page*15,(page+1)*15).map(r=>
     el('div','tr-item',button((r.correct?'✓ ':'× ')+r.w.hanzi,()=>md().open(r.w)),el('div','',
      el('div','',r.w.indonesia),hint(r.given+(r.correct||flash?'':' → '+r.answer))))));
    if(history.length>15)paging.replaceChildren(prev,next);
   }
   review();
   show(box,el('section','tr-box',h(t('Riwayat sesi','本轮记录')),list,paging));
  }
  function advance(){if(!tick())return;index++;if(index>=cards.length)finish(false);else present()}
  function nextButton(){return button(index+1===cards.length?t('Lihat hasil','查看结果'):t('Berikutnya →','下一题 →'),advance,'tr-primary')}
  function present(){
   if(!tick())return;
   bar();
   started=Date.now();
   const w=cards[index],panel=el('article','tr-box tr-card');
   body.replaceChildren(panel);
   if(root.getBoundingClientRect?.().top<0)root.scrollIntoView({block:'start'});
   const feedback=el('section','tr-feedback');feedback.setAttribute('aria-live','polite');
   const submit=(ok,given,q)=>{
    if(!tick()||feedback.childNodes.length)return;
    log(w,ok,given,q.answer);
    feedback.append(el('div','tr-top',h(ok?t('Benar','回答正确'):t('Belum tepat','回答有误')),nextButton()),
      el('strong','tr-answer',q.answer),q.explanation?el('p','tr-explain',q.explanation):el('span'),
      context(w,cfg));
    feedback.scrollIntoView?.({block:'nearest'});
   };
   if(flash){
    const card=target(w,cfg.dir);if(w.review)panel.append(hint(t('Arti sementara · Perlu ditinjau','暂定释义 · 待核对')));
    const front=card.front?el('div','tr-prompt',card.front):play(cfg.dir==='id-audio'?narrow(w):w.hanzi,cfg.dir==='id-audio');
    const flip=button(t('Buka jawaban','查看答案'),()=>{
     if(!tick())return;
     const ratings=[t('Belum hafal','不认识'),t('Sulit','困难'),t('Hampir hafal','基本掌握'),t('Sudah hafal','已掌握')];
     panel.replaceChildren(el('div','tr-prompt',(w.review?t('Arti sementara · ','待核对 · '):'')+card.back),el('div','tr-choices',ratings.map((s,r)=>button((r+1)+' · '+s,()=>{
      if(!tick())return;
      log(w,r>=2,s,card.back,r);advance();
     },r>1?'tr-primary':''))),context(w,cfg));
    },'tr-primary');
    panel.append(el('div','tr-label',label(directions,cfg.dir)),front);
    if(cfg.py&&cfg.dir==='zh-id')panel.append(hint(w.pinyin||''));
    if(cfg.py&&cfg.dir==='sent-id'&&example(w)?.pinyin)panel.append(hint(example(w).pinyin));
    if(cfg.audio&&card.front&&!['zh-py','py-zh'].includes(cfg.dir))panel.append(play(card.front,['id-zh','sent-zh'].includes(cfg.dir)));
    panel.append(flip);
    return;
   }
   let kind=cfg.mode;
   if(['daily','mix','wrong'].includes(kind)){
    const opts=[cfg.dir==='id-zh'?'hanzi':'meaning','pinyin','blank','syn','ant','radical','grammar','compare'];
    if(cfg.audio)opts.push('listen');
    const bag=opts.filter(k=>eligible(w,k,cfg.dir));
    kind=bag[(cfg.mode==='daily'?index:Math.floor(Math.random()*bag.length))%bag.length];
   }
   const q=question(w,kind,cfg,choices);
   if(kind==='pair'){
    q.set=[w];
    for(let k=index+1;k<cards.length&&q.set.length<cfg.difficulty;k++){
     if(!q.set.every(left=>distinct(left,cards[k])))break;
     q.set.push(cards[k]);
    }
   }
   panel.append(el('strong','tr-label',q.head));
   if(kind==='pair'&&q.set.length<2)panel.append(hint(t('Pilih satu pasangan yang cocok untuk kata ini.','请选择此词的配对项。')));
   if(kind==='pair'&&q.set.length>=2){
    const isZh=cfg.dir==='zh-id',a=el('div','tr-stack'),b=el('div','tr-stack');
    const found=new Set(),live=hint(t('Pilih dari kiri lalu cari pasangannya.','先选左侧，再选右侧的对应项。'));
    let selected=null;
    for(const v of shuffled(q.set)){
     const btn=button(isZh?v.hanzi:v.indonesia,()=>{
      if(!tick())return;
      if(selected)selected.btn.setAttribute('aria-pressed','false');
      selected={v,btn};btn.setAttribute('aria-pressed','true');
     });
     if(cfg.py&&isZh&&v.pinyin)btn.append(el('small','',v.pinyin));
     a.append(btn);
    }
    for(const v of shuffled(q.set)){
     const btn=button(isZh?v.indonesia:v.hanzi,()=>{
      if(!tick()||!selected||found.has(selected.v.id))return;
      const left=selected.v,ok=v.id===left.id;
      if(!found.has(left.id))log(left,ok,isZh?v.indonesia:v.hanzi,isZh?left.indonesia:left.hanzi);
      found.add(left.id);selected.btn.disabled=true;
      selected.btn.textContent=left.hanzi+' · '+left.indonesia;
      selected.btn.classList.add(ok?'tr-correct':'tr-incorrect');
      live.textContent=(ok?'✓ ':'× ')+left.hanzi+' · '+left.indonesia;
      for(const right of b.children)if(right.dataset.word===String(left.id))right.disabled=true;
      selected=null;
      if(found.size===q.set.length){
       index+=q.set.length-1;
       bar();feedback.append(nextButton(),...q.set.map(v=>context(v,cfg)));
      }
     });
     btn.dataset.word=v.id;b.append(btn);
    }
    panel.append(live,el('div','tr-choices',a,b));body.append(feedback);
    return;
   }
   if(kind==='order'){
    const output=el('div','tr-zone'),tokens=el('div','tr-row'),chosen=[];
    const undo=button(t('Batalkan satu','撤销'),()=>{const last=chosen.pop();if(last)last.disabled=false;refresh()});
    const checkOrder=button(t('Periksa urutan','核对语序'),()=>{
     if(chosen.length!==q.tokens.length||!tick())return;
     checkOrder.disabled=undo.disabled=true;
     const given=chosen.map(b=>b.textContent).join(cfg.dir==='zh-id'?'':' ');
     submit(given===q.answer,given,q);
    },'tr-primary');
    function refresh(){
     output.textContent=chosen.map(b=>b.textContent).join(' · ')||'___';undo.disabled=!chosen.length;checkOrder.disabled=chosen.length!==q.tokens.length;
    }
    const prompt=el('div','tr-prompt',q.answer);
    const start=button(t('Saya siap','开始还原'),()=>{
     if(!tick())return;
     const pieces=shuffled(q.tokens);
     if(pieces.join('')===q.tokens.join(''))pieces.push(pieces.shift());
     for(const piece of pieces)tokens.append(button(piece,b=>{b.disabled=true;chosen.push(b);refresh()}));
     refresh();panel.replaceChildren(h(q.head),hint(q.prompt),output,tokens,row(undo,checkOrder));
    },'tr-primary');
    panel.append(hint(t('Ingat urutan contoh ini. Susun kembali persis seperti contoh, meski susunan lain juga mungkin benar.','记住以下语序。请按原句还原，其他语序也可能正确。')),prompt,start);body.append(feedback);
    return;
   }
   if(q.audio)panel.append(play(q.audio,cfg.dir==='id-zh'));
   else if(q.prompt)panel.append(el('div','tr-prompt',q.prompt));
   if(q.hint)panel.append(el('p','tr-hint',q.hint));
   if(cfg.audio&&!q.audio&&q.prompt===w.hanzi)panel.append(play(w.hanzi));
   if(cfg.audio&&!q.audio&&q.prompt===w.indonesia)panel.append(play(narrow(w),true));
   if(q.choices.length<2){
    panel.append(hint(t('Pilihan pembanding tidak cukup. Pelajari kata ini tanpa memengaruhi skor.','没有足够的干扰项，此词仅供学习，不计分。')),context(w,cfg),nextButton());
    return;
   }
   const grid=el('div','tr-choices');
   for(const value of q.choices){
    const b=button(value,()=>{
     if(!tick())return;
     for(const c of grid.children){c.disabled=true;if(c.textContent===q.answer)c.classList.add('tr-correct')}
     if(value!==q.answer)b.classList.add('tr-incorrect');
     submit(value===q.answer,value,q);
    });
    grid.append(b);
   }
   panel.append(grid);
   body.append(feedback);
  }
  if(deadline)state.clock=setInterval(tick,250);
  present();
 }
 setup();
}
window.Training={render,stop};
})();
