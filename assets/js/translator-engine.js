/* Translation analysis, independent of the search suggestion path.
   Offsets always refer to original Unicode code points, never normalized text. */
(function (root) {
'use strict';
const length = s => Array.from(s).length;
const han = /^\p{Script=Han}/u;
const compact = s => s.replace(/[\s'’·-]/g,'');
const norm = s => s.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
const latin = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const graphemes = typeof Intl !== 'undefined' && Intl.Segmenter ?
  new Intl.Segmenter('zh',{granularity:'grapheme'}) : null;
function units(text) {
  if (typeof text !== 'string' || /[\ud800-\udfff]/u.test(text)) throw new TypeError('Teks Unicode tidak valid.');
  if (graphemes) return Array.from(graphemes.segment(text), s => s.segment);
  // An older browser still needs to protect CRLF, variant selectors and joined emoji.
  return text.match(/\r\n|\p{Regional_Indicator}{2}|.[\p{M}\p{Emoji_Modifier}]*(?:\u200d.[\p{M}\p{Emoji_Modifier}]*)*/gsu) || [];
}
const ends = /^[。！？!?…\r\n]/u, closers = /^[”’"』」】）》)]/u;
function sentences(text) {
  const a=units(text), out=[];
  let s='', finish=false;
  for(let i=0;i<a.length;i++) {
    const c=a[i];
    if(finish && !ends.test(c) && !closers.test(c) && !/^[\s.]/u.test(c)) {
      out.push(s); s=''; finish=false;
    }
    s+=c;
    if(ends.test(c) || (c==='.' && !(/[\p{L}\p{N}]$/u.test(a[i-1]||'') && /^[\p{L}\p{N}]/u.test(a[i+1]||'')))) {
      // Indonesian titles and abbreviations usually precede a proper name.
      if(c!=='.' || !/(?:^|\s)(?:Dr|dr|Prof|Ir|Sdr|Hj|Bpk|Jl|No|Tn|Ny)\.$/.test(s)) finish=true;
    }
  }
  if(s) out.push(s);
  return out;
}
function chunks(text,limit=1500) {
  if(!Number.isInteger(limit)||limit<1||limit>1500) throw new RangeError('Batas harus 1–1.500 karakter.');
  const out=[];
  let run='', n=0;
  for(const part of sentences(text)){
    const size=length(part);
    if(run && n+size>limit){out.push(run);run='';n=0}
    if(size<=limit){run+=part;n+=size;continue}
    const a=units(part);
    for(let i=0;i<a.length;) {
      let end=i, used=0, boundary=i;
      while(end<a.length && used+length(a[end])<=limit) {
        const g=a[end++];used+=length(g);
        if(/^[，,；;、：:\s]/u.test(g)) boundary=end;
      }
      if(end===i) throw new RangeError('Satu grafem melebihi batas karakter.');
      if(end===a.length){run=a.slice(i).join('');n=used;break}
      if(boundary>i) end=boundary;
      out.push(a.slice(i,end).join(''));i=end;
    }
  }
  if(run)out.push(run);
  return out;
}

// Legal syllable inventory used only for splitting existing tone-marked text.
// Explicit separators are hard boundaries. Erhua -r occupies one position for 儿.
const syllableSet = new Set(('a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu long lou lu luan lun luo lue ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nue o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rao rang re ren reng ri rong rou ru ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo ng n hng').split(' '));
function align(hz,pinyin,chars){
  if(!pinyin) return [];
  const hanzi=Array.from(hz), py=pinyin.normalize('NFC');
  if(hanzi.length===1)return [py];
  function solve(offset,index){
    if(index===hanzi.length)return offset===py.length?[]:null;
    const possible = chars[hanzi[index]]?.pinyin?.split(/\s*[,/]\s*/).map(latin)||[];
    const choices=[];
    for(let n=1;n<=6 && offset+n<=py.length;n++){
      const s=py.slice(offset,offset+n);
      if(compact(s)!==s)break;
      if((s.normalize('NFD').match(/[\u0300\u0301\u0304\u030c]/g)||[]).length>1)break;
      const plain=latin(s);
      // In a multi-syllable pinyin word an initial a/e/o requires an apostrophe.
      if(index>0 && /^[aeo]/.test(plain) && compact(py[offset-1])!=='')continue;
      if(!syllableSet.has(plain) && !(s==='r' && hanzi[index]==='儿'))continue;
      let next=offset+n;
      while(next<py.length&&compact(py[next])==='')next++;
      choices.push({s,next,weight:(possible.includes(plain)?20:0)+(next>offset+n?10:0)+n});
    }
    for(const {s,next} of choices.sort((a,b)=>b.weight-a.weight)){
      const rest=solve(next,index+1);
      if(rest)return [s,...rest];
    }
    return null;
  }
  return solve(0,0)||[];
}

// Project-authored, ungraded supplementary material for the translator.
// Never assign HSK IDs or overwrite source data.
const POS={n:'Kata benda',v:'Kata kerja',p:'Kata ganti',a:'Kata sifat',x:'Ungkapan',t:'Keterangan waktu',d:'Kata keterangan',u:'Partikel',k:'Kata penggolong'};
const phrases=[
['植物学家','植物學家','zhíwùxuéjiā','n','ahli botani','她是植物学家。','Tā shì zhíwùxuéjiā.','Dia seorang ahli botani.'],
['植物学','植物學','zhíwùxué','n','botani','我在大学学植物学。','Wǒ zài dàxué xué zhíwùxué.','Saya belajar botani di universitas.'],
['环保','環保','huánbǎo','n','perlindungan lingkungan','环保很重要。','Huánbǎo hěn zhòngyào.','Perlindungan lingkungan sangat penting.'],
['环保','環保','huánbǎo','a','ramah lingkungan','这种袋子更环保。','Zhè zhǒng dàizi gèng huánbǎo.','Tas jenis ini lebih ramah lingkungan.'],
['环境保护','環境保護','huánjìng bǎohù','n','perlindungan lingkungan','环境保护需要大家的努力。','Huánjìng bǎohù xūyào dàjiā de nǔlì.','Melindungi lingkungan membutuhkan upaya kita semua.'],
['高铁','高鐵','gāotiě','n','kereta cepat','我们坐高铁去上海。','Wǒmen zuò gāotiě qù Shànghǎi.','Kami naik kereta cepat ke Shanghai.'],
['高铁','高鐵','gāotiě','n','jalur kereta cepat','这条高铁去年通车了。','Zhè tiáo gāotiě qùnián tōngchē le.','Jalur kereta cepat ini mulai beroperasi tahun lalu.'],
['高速铁路','高速鐵路','gāosù tiělù','n','jalur kereta api berkecepatan tinggi','这是一条高速铁路。','Zhè shì yì tiáo gāosù tiělù.','Ini jalur kereta api berkecepatan tinggi.'],
['交管','交管','jiāoguǎn','n','manajemen lalu lintas','交管部门发布了通知。','Jiāoguǎn bùmén fābù le tōngzhī.','Dinas yang mengatur lalu lintas mengeluarkan pemberitahuan.'],
['交通管理','交通管理','jiāotōng guǎnlǐ','n','pengaturan lalu lintas','他负责交通管理。','Tā fùzé jiāotōng guǎnlǐ.','Dia bertanggung jawab atas pengaturan lalu lintas.'],
['上海','上海','Shànghǎi','n','Shanghai','她住在上海。','Tā zhù zài Shànghǎi.','Dia tinggal di Shanghai.'],
['印度尼西亚','印度尼西亞','Yìndùníxīyà','n','Indonesia','我来自印度尼西亚。','Wǒ láizì Yìndùníxīyà.','Saya berasal dari Indonesia.'],
['印尼','印尼','Yìnní','n','Indonesia','我在印尼工作。','Wǒ zài Yìnní gōngzuò.','Saya bekerja di Indonesia.'],
['早上好','早上好','zǎoshang hǎo','x','selamat pagi','老师，早上好！','Lǎoshī, zǎoshang hǎo!','Selamat pagi, Bu Guru!'],
['晚上好','晚上好','wǎnshang hǎo','x','selamat malam','大家晚上好！','Dàjiā wǎnshang hǎo!','Selamat malam, semuanya!'],
['晚安','晚安','wǎn’ān','x','selamat tidur','晚安，明天见！','Wǎn’ān, míngtiān jiàn!','Selamat tidur, sampai besok!'],
['吃饭','吃飯','chīfàn','v','makan','我们一起吃饭吧。','Wǒmen yìqǐ chīfàn ba.','Mari kita makan bersama.'],
['饭','飯','fàn','n','nasi atau makanan','饭做好了。','Fàn zuòhǎo le.','Makanan sudah siap.'],
['早饭','早飯','zǎofàn','n','sarapan','你吃早饭了吗？','Nǐ chī zǎofàn le ma?','Kamu sudah sarapan?'],
['午饭','午飯','wǔfàn','n','makan siang','午饭吃什么？','Wǔfàn chī shénme?','Makan apa untuk makan siang?'],
['晚饭','晚飯','wǎnfàn','n','makan malam','我在家吃晚饭。','Wǒ zài jiā chī wǎnfàn.','Saya makan malam di rumah.'],
['泡','泡','pào','v','merendam atau menyeduh','先把粉丝泡软。','Xiān bǎ fěnsī pào ruǎn.','Rendam soun sampai lunak.'],
['洗手','洗手','xǐshǒu','v','mencuci tangan','饭前要洗手。','Fàn qián yào xǐshǒu.','Cucilah tangan sebelum makan.'],
['手','手','shǒu','n','tangan','我的手很冷。','Wǒ de shǒu hěn lěng.','Tangan saya dingin sekali.'],
['学','學','xué','v','belajar','我想学中文。','Wǒ xiǎng xué Zhōngwén.','Saya ingin belajar bahasa Mandarin.'],
['上学','上學','shàngxué','v','bersekolah','她走路去上学。','Tā zǒulù qù shàngxué.','Dia pergi ke sekolah dengan berjalan kaki.'],
['汉字','漢字','Hànzì','n','aksara Han','这个汉字怎么读？','Zhège Hànzì zěnme dú?','Bagaimana cara membaca aksara Han ini?'],
['大学','大學','dàxué','n','universitas','这所大学很有名。','Zhè suǒ dàxué hěn yǒumíng.','Universitas ini sangat terkenal.'],
['研究生','研究生','yánjiūshēng','n','mahasiswa pascasarjana','她是一名研究生。','Tā shì yì míng yánjiūshēng.','Dia mahasiswa pascasarjana.'],
['第一名','第一名','dì yī míng','n','peringkat pertama','他得了第一名。','Tā dé le dì yī míng.','Dia meraih peringkat pertama.'],
['名','名','míng','k','kata penggolong orang dalam ragam formal','她是一名老师。','Tā shì yì míng lǎoshī.','Dia seorang guru.'],
['每天','每天','měitiān','t','setiap hari','我每天都走路。','Wǒ měitiān dōu zǒulù.','Saya berjalan kaki setiap hari.'],
['以后','以後','yǐhòu','t','setelah itu atau di kemudian hari','以后再说吧。','Yǐhòu zài shuō ba.','Kita bicarakan nanti saja.'],
['这里','這裡','zhèlǐ','p','di sini','这里很安静。','Zhèlǐ hěn ānjìng.','Di sini tenang sekali.'],
['那里','那裡','nàlǐ','p','di sana','他在那里等你。','Tā zài nàlǐ děng nǐ.','Dia menunggumu di sana.'],
['哪里','哪裡','nǎlǐ','p','di mana','车站在哪里？','Chēzhàn zài nǎlǐ?','Di mana stasiunnya?'],
['这样','這樣','zhèyàng','p','begini atau seperti ini','这样做行吗？','Zhèyàng zuò xíng ma?','Bolehkah melakukannya seperti ini?'],
['他们','他們','tāmen','p','mereka','他们都来了。','Tāmen dōu lái le.','Mereka semua sudah datang.'],
['她们','她們','tāmen','p','mereka (perempuan)','她们是姐妹。','Tāmen shì jiěmèi.','Mereka kakak beradik perempuan.'],
['你们','你們','nǐmen','p','kalian','你们好吗？','Nǐmen hǎo ma?','Apa kabar kalian?'],
['们','們','men','u','akhiran jamak untuk orang','同学们来了。','Tóngxuémen lái le.','Teman-teman sekelas sudah datang.'],
['事','事','shì','n','hal atau urusan','这件事很重要。','Zhè jiàn shì hěn zhòngyào.','Urusan ini sangat penting.'],
['做事','做事','zuòshì','v','mengerjakan sesuatu','他做事很认真。','Tā zuòshì hěn rènzhēn.','Dia sangat teliti dalam bekerja.'],
['跑','跑','pǎo','v','berlari','他跑得很快。','Tā pǎo de hěn kuài.','Dia berlari sangat cepat.'],
['走路','走路','zǒulù','v','berjalan kaki','我们走路去吧。','Wǒmen zǒulù qù ba.','Ayo kita jalan kaki ke sana.'],
['出门','出門','chūmén','v','keluar rumah','我刚出门。','Wǒ gāng chūmén.','Saya baru saja keluar rumah.'],
['雨','雨','yǔ','n','hujan','雨停了。','Yǔ tíng le.','Hujan sudah berhenti.'],
['地铁站','地鐵站','dìtiězhàn','n','stasiun kereta bawah tanah','地铁站就在前面。','Dìtiězhàn jiù zài qiánmiàn.','Stasiun kereta bawah tanah tepat di depan.'],
['火车','火車','huǒchē','n','kereta api','火车来了。','Huǒchē lái le.','Kereta api sudah datang.'],
['行李','行李','xíngli','n','barang bawaan','行李很重。','Xíngli hěn zhòng.','Barang bawaannya berat.'],
['行长','行長','hángzhǎng','n','kepala bank','他是银行行长。','Tā shì yínháng hángzhǎng.','Dia direktur bank itu.'],
['下班','下班','xiàbān','v','selesai bekerja','我六点下班。','Wǒ liù diǎn xiàbān.','Saya selesai bekerja pukul enam.'],
['见','見','jiàn','v','bertemu atau melihat','明天见！','Míngtiān jiàn!','Sampai besok!'],
['书店','書店','shūdiàn','n','toko buku','附近有书店吗？','Fùjìn yǒu shūdiàn ma?','Ada toko buku di dekat sini?'],
['读书','讀書','dúshū','v','membaca buku atau menempuh pendidikan','我喜欢读书。','Wǒ xǐhuan dúshū.','Saya suka membaca buku.'],
['后','後','hòu','t','sesudah atau belakang','下班后我回家。','Xiàbān hòu wǒ huí jiā.','Saya pulang setelah selesai bekerja.'],
['前','前','qián','t','sebelum atau depan','睡前别喝咖啡。','Shuì qián bié hē kāfēi.','Jangan minum kopi sebelum tidur.'],
['天','天','tiān','n','hari atau langit','我住了三天。','Wǒ zhù le sān tiān.','Saya tinggal selama tiga hari.'],
['海','海','hǎi','n','laut','我想去看海。','Wǒ xiǎng qù kàn hǎi.','Saya ingin melihat laut.'],
['中','中','zhōng','n','tengah atau dalam','他在人群中。','Tā zài rénqún zhōng.','Dia berada di tengah kerumunan.'],
['得到','得到','dédào','v','memperoleh','她得到了帮助。','Tā dédào le bāngzhù.','Dia mendapat bantuan.'],
['没','沒','méi','d','belum atau tidak','我还没吃饭。','Wǒ hái méi chīfàn.','Saya belum makan.'],
['杯','杯','bēi','k','gelas atau cangkir untuk menghitung minuman','我想喝一杯水。','Wǒ xiǎng hē yì bēi shuǐ.','Saya ingin minum segelas air.'],
['帮','幫','bāng','v','membantu','请帮我开门。','Qǐng bāng wǒ kāimén.','Tolong bukakan pintu untuk saya.'],
['开会','開會','kāihuì','v','mengadakan atau mengikuti rapat','我们下午开会。','Wǒmen xiàwǔ kāihuì.','Kami rapat sore ini.'],
['开车','開車','kāichē','v','mengemudi','我开车去上班。','Wǒ kāichē qù shàngbān.','Saya menyetir ke tempat kerja.'],
['车','車','chē','n','kendaraan atau mobil','车停在门口。','Chē tíng zài ménkǒu.','Mobilnya diparkir di depan pintu.'],
['上车','上車','shàngchē','v','naik kendaraan','请先上车。','Qǐng xiān shàngchē.','Silakan naik dulu.'],
['下车','下車','xiàchē','v','turun dari kendaraan','我在下一站下车。','Wǒ zài xià yí zhàn xiàchē.','Saya turun di pemberhentian berikutnya.'],
['印尼语','印尼語','Yìnníyǔ','n','bahasa Indonesia','你会说印尼语吗？','Nǐ huì shuō Yìnníyǔ ma?','Apakah kamu bisa berbahasa Indonesia?'],
['口语','口語','kǒuyǔ','n','bahasa lisan','我每天练习口语。','Wǒ měitiān liànxí kǒuyǔ.','Saya berlatih berbicara setiap hari.'],
['生日快乐','生日快樂','shēngrì kuàilè','x','selamat ulang tahun','祝你生日快乐！','Zhù nǐ shēngrì kuàilè!','Selamat ulang tahun!'],
['早','早','zǎo','a','awal atau pagi','现在还早。','Xiànzài hái zǎo.','Sekarang masih pagi.'],
['早安','早安','zǎo’ān','x','selamat pagi','早安，妈妈！','Zǎo’ān, māma!','Selamat pagi, Bu!'],
['星期天','星期天','xīngqītiān','n','hari Minggu','星期天我休息。','Xīngqītiān wǒ xiūxi.','Saya beristirahat pada hari Minggu.'],
['明年','明年','míngnián','t','tahun depan','明年我去中国。','Míngnián wǒ qù Zhōngguó.','Tahun depan saya pergi ke Tiongkok.'],
['酒店','酒店','jiǔdiàn','n','hotel','这家酒店很安静。','Zhè jiā jiǔdiàn hěn ānjìng.','Hotel ini tenang sekali.'],
['歌','歌','gē','n','lagu','这首歌很好听。','Zhè shǒu gē hěn hǎotīng.','Lagu ini enak didengar.'],
['笔','筆','bǐ','n','alat tulis','你有笔吗？','Nǐ yǒu bǐ ma?','Kamu punya alat tulis?'],
['纸','紙','zhǐ','n','kertas','请给我一张纸。','Qǐng gěi wǒ yì zhāng zhǐ.','Tolong beri saya selembar kertas.'],
['红色','紅色','hóngsè','n','warna merah','我喜欢红色。','Wǒ xǐhuan hóngsè.','Saya suka warna merah.'],
['好看','好看','hǎokàn','a','bagus atau menarik untuk dilihat','这部电影很好看。','Zhè bù diànyǐng hěn hǎokàn.','Film ini bagus sekali.'],
['心','心','xīn','n','hati atau jantung','我的心跳得很快。','Wǒ de xīn tiào de hěn kuài.','Jantung saya berdetak sangat cepat.'],
['变','變','biàn','v','berubah atau menjadi','天变冷了。','Tiān biàn lěng le.','Cuaca menjadi dingin.'],
['下雪','下雪','xiàxuě','v','turun salju','外面下雪了。','Wàimian xiàxuě le.','Salju turun di luar.'],
['周','週','zhōu','n','minggu atau pekan','下周见！','Xià zhōu jiàn!','Sampai jumpa minggu depan!'],
['得奖','得獎','déjiǎng','v','memenangi penghargaan','他得奖了。','Tā déjiǎng le.','Dia meraih penghargaan.']
];
const abbreviations = new Map([['环保','环境保护'],['高铁','高速铁路'],['交管','交通管理'],['印尼','印度尼西亚']]);
const idioms = new Set('一举两得 画蛇添足 半途而废 自相矛盾 掩耳盗铃 胸有成竹 因地制宜 心灵手巧 无济于事 揠苗助长 无可奈何 爱不释手 走投无路 异口同声 一心一意 光明正大'.split(' '));

const preferred = new Map(Object.entries({
  'saya':'我','aku':'我','kamu':'你','anda':'您','kami':'我们','kita':'我们','dia':'他','mereka':'他们',
  'teman':'朋友','guru':'老师','siswa':'学生','murid':'学生','air':'水','kopi':'咖啡','teh':'茶','nasi':'米饭',
  'makan':'吃','minum':'喝','kerja':'工作','pekerjaan':'工作','bekerja':'工作','pekerja':'工人','karyawan':'员工',
  'buku':'书','sekolah':'学校','belajar':'学习','membaca':'读','pergi':'去','rumah':'家','membeli':'买','datang':'来',
  'bahasa mandarin':'汉语','mandarin':'汉语','aksara mandarin':'汉字','hanzi':'汉字','hari ini':'今天','apa kabar':'你好吗',
  'selamat pagi':'早上好','selamat tidur':'晚安','selamat malam':'晚上好','terima kasih':'谢谢','halo':'你好',
  'kereta cepat':'高铁','kereta api cepat':'高铁','kereta berkecepatan tinggi':'高铁','jalur kereta cepat':'高速铁路',
  'ramah lingkungan':'环保','perlindungan lingkungan':'环境保护','manajemen lalu lintas':'交通管理',
  'ahli botani':'植物学家','botani':'植物学','tumbuhan':'植物','penggemar':'粉丝','soun':'粉丝','sohun':'粉丝',
  'sama-sama':'不客气','dengan':'跟','dan':'和','terjemahan':'翻译','terjemahkan':'翻译','bank':'银行',
  'pabrik':'工厂','berat':'重','mudah':'容易','baik':'好','berlari':'跑','kereta api':'火车','cinta':'爱',
  'indonesia':'印度尼西亚','tiongkok':'中国','apel':'苹果','bahasa indonesia':'印尼语','maaf':'对不起'
}));

// Small, deliberately bounded context windows. Distinct readings remain visible.
function choose(h,left,right,meanings) {
  const nearby = left+right;
  const reading = p => meanings.findIndex(m=>m.pinyin===p);
  const type = word => meanings.findIndex(m=>m.wordType.includes(word));
  switch (h) {
    case '粉丝':
      if(/碗|煮|汤|泡|拌|炒|吃|虾|菜|蒸|煲|干粉|锅|煎|凉拌|食材|绿豆/.test(nearby))return 0;
      if(/们|歌手|喜欢|支持|球星|演员|明星|关注|歌迷|演唱会|偶像|剧院|签名|球迷|铁杆|忠实|万人/.test(nearby)||/[我你他她们]的$/.test(left)||/是.{0,8}的$/.test(left))return 1;
      break;
    case '高铁':
      if(/条|建造|修建|通车|开通|线路/.test(nearby))return 1;
      if(/站|票|乘|去|坐|列|上|下|搭/.test(nearby))return 0;
      break;
    case '环保':
      if(/[更很太最真]$/.test(left)||/^的/.test(right))return 1;
      if(/^很|^问题|^部门|^工作|^意识|^政策/.test(right)||/重视|支持|关注/.test(left))return 0;
      break;
    case '得':
      if(/^了(?:第|满|高|奖|分|病|一|两|三|四|五|六|七|八|九|十|[0-9])|^(?:第一|满分|奖|病|分)/.test(right))return reading('dé');
      if(/^(?:去|走|做|说|上班|赶|回|努力|学习|先|马上|快点|吃|听|看|写|买|等|工作|休息|睡|读|打|再|来|把|给|换|帮|出|早|离|找|带|付|坐|下|用|到|抓紧|让|想|开|准备)/.test(right) && !/[听看做说写跑吃玩读]$/.test(left))return reading('děi');
      if(left && (/^(?:很|太|真|不|更|还|比|像|好|快|慢|清楚|懂|多|少|了|起|住|出|到|完|下|见)/.test(right)||/[跑说听学玩吃看写做读唱走打笑累]$/.test(left)))return reading('de');
      break;
    case '地':
      if(/^(?:上|下|里|面|板|带|方|点|区|址|铁|图|球|震|形|位|道)/.test(right)||/[片块亩耕种土空落本场]$/.test(left))return 0;
      if(left && right)return 1;
      break;
    case '行':
      if(/[一二三四五六七八九十几两每上下一首末第0-9]$/.test(left)||/^字|^诗/.test(right))return 1;
      if(/(?:这|那|入|干)$/.test(left))return 2;
      if(/靠右|靠左|前|步|通|随|旅|单|滑|慢|飞|远|骑|航|直|执|进|出|夜|人/.test(left.slice(-2)))return 3;
      if(/^吗|^不行|^吧|^了|^啊|^的/.test(right)||/不|做|也|能|还|可|都/.test(left))return 0;
      break;
    case '重':
      if(/^(?:读|来|做|写|看|说|开|播|审|建|试|走|拍|学|复|温|启|逢|返|演|组|考|置|回|申|修|算|装|选|再)/.test(right))return 2;
      if(/病|伤|后果|责任|问题|情况/.test(left))return 1;
      if(left||right)return 0;
      break;
    case '了': if(/(?:[吃去看做买写听来受走用说办忘完读喝带坐找][得不])$/.test(left))return reading('liǎo'); if(/^(?:吗|吧|啊|呢|呀)/.test(right)||/下雨|变|太|快要/.test(left))return 1; if(left)return 0; break;
    case '东西': if(/走向|方向|两侧|南北|两地|方文化|贯穿|横跨/.test(nearby))return 1; if(nearby)return 0;break;
    case '结果': if(/树|开花|果园|枝头/.test(left))return 2; if(!left&&/迟到|他|她|我|没/.test(right))return 1; if(nearby)return 0;break;
    case '花': if(/^(?:了|钱|时间|费|多少|几|一|两|三|四|五|六|七|八|九|十|[0-9])/.test(right))return type('kerja'); if(/朵|鲜|红|束|买|看|种|摘/.test(left)||/^很|^真|^开/.test(right))return type('benda');break;
    case '工作': if(/(?:的|份|项|找|换|新|这|那|一份|完成)$/.test(left))return type('benda');if(/(?:在|去|他|我|你|她|要|能|银行|公司|学校|工厂|医院|办公室|每天)$/.test(left))return type('kerja');break;
    case '包': if(/^(?:早餐|午餐|晚餐|邮)/.test(right))return 3; if(/[个的背提书皮]$/.test(left)||/^很/.test(right))return 0;break;
    case '还':if(/^给|^钱|^书|^我|^他|^她|^你|^贷款|^债/.test(right))return reading('huán'); if(nearby)return reading('hái');break;
    case '只': if(/[一二两三四五六七八九十几每这那0-9]$/.test(left))return reading('zhī'); if(right)return reading('zhǐ'); break;
    case '过': if(/[来去吃做听看见说试学读写到玩住买去喝]$/.test(left)&&!/^去|^来/.test(right))return reading('guo');if(right)return 1;break;
    case '长': if(/^大|^高|^得|^出/.test(right)||/校|班|组|队|部长|市|厂|县|店|处/.test(left.slice(-1)))return reading('zhǎng');if(nearby)return 0; break;
    case '干':if(/^活|^什么|^吗|^嘛|^事|^得/.test(right))return reading('gàn');if(/衣服|晒|头发|洗|喝/.test(left))return reading('gān');break;
    case '好':if(/^学|^奇|^客/.test(right))return reading('hào');if(/[做写修吃准备说洗]$/.test(left))return 1;if(nearby)return 0;break;
    case '着':if(/睡|找/.test(left.slice(-1))&&/^了/.test(right))return reading('zháo');if(left)return 0;break;
    case '坐':if(/^(?:高铁|火车|地铁|车|飞机|出租车|公交|船)/.test(right))return 1;if(nearby)return 0;break;
    case '把':if(/[一二两三几每]$/.test(left))return 1; if(right)return 0;break;
    case '的':if(/[他她我你们]$/.test(left)&&right)return 0; if(!right && left)return 2;break;
    case '爱':if(/的$/.test(left))return 2;if(/^[他她我你]/.test(right))return 0;if(right)return 3;break;
    case '叫':if(/^(?:什么名字|小|王|张|李)/.test(right))return 0;break;
    case '假':if(/(?:[休放请寒暑]|请了?.{1,3}天)$/.test(left))return reading('jià');if(right)return reading('jiǎ');break;
    case '种':if(/^树|^花|^地|^菜|^田/.test(right)&&!/[一几那这]$/.test(left))return reading('zhòng'); if(left)return 0;break;
    case '空':if(/[有没有抽得]$/.test(left))return reading('kòng');if(/^的|^了/.test(right))return reading('kōng');break;
    case '教':if(/^我|^他|^她|^你|^学|^中文|^汉语/.test(right))return reading('jiāo');break;
    case '倒':if(/^水|^茶|^酒|^车|^进|^给|^出/.test(right))return reading('dào');if(/跌|摔|累|推/.test(left))return reading('dǎo');break;
    case '发':if(/^给|^邮件|^消息/.test(right))return 0;if(/头|白|卷|黑|短|长/.test(left.slice(-1)))return 1;break;
  }
  return -1;
}
function create(index,chars=root.MD?.chars||{}) {
  const zh=new Map(),id=new Map(),variant=new Map(),entries=new Map();
  const trad=s=>s.replace(/喫/g,'吃').replace(/牀/g,'床').replace(/裏/g,'裡').replace(/爲/g,'為');
  const normalized = s=>s.replace(/裡/g,'裏').replace(/喫/g,'吃').replace(/爲/g,'為');
  let max=1;
  const mapVariant=(simple,hant)=>{
    const a=Array.from(simple),b=Array.from(hant);
    if(a.length===b.length)for(let i=0;i<a.length;i++)if(a[i]!==b[i]&&!variant.has(b[i]))variant.set(b[i],a[i]);
  };
  for(const [h,ch] of Object.entries(chars))if(ch.traditional)mapVariant(h,ch.traditional);
  for(const w of index.list){
    zh.set(w.hanzi,w);
    for(const tr of [w.traditional,...w.sources.map(s=>s.traditional)]){
      if(!tr)continue;
      mapVariant(w.hanzi,tr);
      if(!zh.has(tr))zh.set(tr,w);
      if(!zh.has(trad(tr)))zh.set(trad(tr),w);
    }
    max=Math.max(max,length(w.hanzi));
  }
  const supplemental=new Map();
  for(const [hanzi,traditional,pinyin,k,indonesia,ex,py,tr] of phrases) {
    if(index.terms.has(hanzi))continue;
    if(!supplemental.has(hanzi)){
      const w={id:'local-'+hanzi,hanzi,traditional,pinyin,pos:POS[k],indonesia,uses:[],sources:[],extra:true};
      zh.set(hanzi,w);zh.set(traditional,w);supplemental.set(hanzi,w);mapVariant(hanzi,traditional);
      max=Math.max(max,length(hanzi));
    }
    const w=supplemental.get(hanzi);
    if(w.uses.length)w.indonesia+=' / '+indonesia;
    w.uses.push({hanzi:ex,pinyin:py,indonesia:tr,jenis:POS[k],makna:indonesia,bacaan:pinyin});
  }
  const reverse=(key,w)=>{
    const k=norm(key);
    if(k&&!id.has(k))id.set(k,w);
  };
  for(const w of [...index.list,...supplemental.values()]){
    for(const part of [w.indonesia,...w.sources.map(s=>s.indonesia),...w.uses.map(u=>u.makna)]){
      if(!part)continue;
      reverse(part,w);
      for(const sense of part.replace(/\([^()]*\)/g,'').split(/[,;/]|\s+atau\s+/))reverse(sense,w);
    }
  }
  for(const [label,hz] of preferred)if(zh.has(hz))id.set(label,zh.get(hz));
  function simplify(s){return Array.from(normalized(s),c=>variant.get(c)||c).join('')}
  function exact(s){return zh.get(s)||zh.get(simplify(s))}
  function lookup(text,direction='zh-id',script='Hans'){
    if(typeof text!=='string'||!text.trim())return null;
    const key=norm(text);
    if(direction==='id-zh'){
      if(key==='apa kabar')return script==='Hant'?'你好嗎':'你好吗';
      const w=id.get(key);
      return w?(script==='Hant'?trad(w.traditional):w.hanzi):null;
    }
    const w=exact(text.trim());
    return w ? w.indonesia.replaceAll(' / ',' atau ') : null;
  }
  function lexical(w){
    if(entries.has(w))return entries.get(w);
    const own=w.uses||[];
    const extra=w.sources.filter(s=>s.example&&!own.some(u=>u.sourceId===s.id||u.makna===s.indonesia&&u.bacaan===s.pinyin))
      .map(s=>({...s.example,jenis:s.pos,makna:s.indonesia,bacaan:s.pinyin,sourceId:s.id}));
    const uses=[...own,...extra];
    if(w.hanzi==='了')uses.push({jenis:'Pelengkap kemungkinan',bacaan:'liǎo',makna:'sanggup menyelesaikan atau melakukan sesuatu',hanzi:'我去不了。',pinyin:'Wǒ qù bu liǎo.',indonesia:'Saya tidak bisa pergi.',sourceId:'local-了'});
    const meanings=[],examples=[],sources=new Set(w.sources.map(s=>s.id));
    for(const u of uses) {
      const source=u.sourceId||w.id;
      const sense=meanings.some(m=>m.id===source)?source+'-'+meanings.length:source;
      sources.add(source);
      meanings.push({id:sense,idText:u.makna||w.indonesia,wordType:u.jenis||w.pos,pinyin:u.bacaan||w.pinyin.split(/[,，/]/)[0],source});
      if(u.hanzi&&u.pinyin&&u.indonesia)examples.push({sense,zh:u.hanzi,pinyin:u.pinyin,idText:u.indonesia});
    }
    if(!meanings.length){
      sources.add(w.id);
      meanings.push({id:w.id,idText:w.indonesia,wordType:w.pos,pinyin:w.pinyin.split(/[,，/]/)[0],source:w.id});
    }
    const data={meanings,examples,sources:[...sources]};entries.set(w,data);return data;
  }
  const blank=(start,end,text,kind)=>({start,end,text,kind,important:false,pinyin:null,syllables:[],wordType:null,
    meanings:[],hskLevel:null,hskVersion:null,examples:[],sources:[],verificationStatus:'needs_review'});
  function rich(w,start,end,text,left,right,fromId=false){
    const data=lexical(w), h=w.hanzi;
    let n=data.meanings.length===1?0:choose(h,left,right,data.meanings);
    if(fromId){
      const origin=norm(text)==='sohun'?'soun':norm(text);
      n=data.meanings.findIndex(m=>norm(m.idText).split(/[,;/]|\s+atau\s+/).map(a=>a.trim()).includes(origin));
      if(n<0&&data.meanings.length===1)n=0;
    }
    if(!data.meanings[n])n=-1;
    const sense=data.meanings[n];
    const reading=sense?.pinyin||w.pinyin.split(/[,，/]/)[0];
    const full=abbreviations.get(h);
    const kind=full?'abbreviation':idioms.has(h)||w.pos?.includes('Idiom')?'idiom':'word';
    const token={...blank(start,end,text,kind),important:kind!=='word'||length(h)>1||new Set(data.meanings.map(m=>m.pinyin)).size>1,
      hanzi:h,traditional:trad(w.traditional||h),wordId:w.extra?null:w.id,
      pinyin:reading,syllables:align(h,reading,chars),wordType:sense?.wordType||w.pos,
      meanings:data.meanings.map((m,i)=>({...m,selected:i===n})),examples:data.examples.map(e=>({...e})),sources:[...data.sources]};
    if(sense && !w.extra && index.ids.has(sense.source))token.wordId=sense.source;
    if(full){
      const expanded=zh.get(full);
      token.abbreviation={short:text,full,pinyin:expanded.pinyin,idText:expanded.indonesia,sources:[w.id,expanded.id]};
    }
    if(h==='植物学家'||h==='植物学'){
      token.components=(h==='植物学家'?['植物学','植物']:['植物']).map(key=>{
        const entry=zh.get(key);return {hanzi:key,pinyin:entry.pinyin,idText:entry.indonesia};
      });
    }
    return token;
  }

  // Weighted paths are computed over uninterrupted Hanzi runs. A split is never
  // permitted inside a grapheme; an unmatched grapheme has its own lossless edge.
  function hanRun(gs,base,out){
    const a=gs.map(simplify), n=a.length;
    const score=new Float64Array(n+1),path=Array(n);
    for(let i=n-1;i>=0;i--) {
      let best=score[i+1]-10;path[i]={j:i+1};
      let key='',raw='';
      for(let j=i+1;j<=n&&j<=i+max;j++){
        key+=a[j-1];raw+=gs[j-1];
        const w=zh.get(raw)||zh.get(key);if(!w)continue;
        const size=j-i;
        let gain=size*size+size*3;
        // Resolve common alternative cuts without overriding an isolated lemma.
        if(i || j<n){
          const left=a.slice(Math.max(i-5,0),i).join(''),right=a.slice(j,j+5).join('');
          if(w.hanzi==='一行'&&(/第|上|下|读|写|每|这|那/.test(left.slice(-1))||/^字|^诗/.test(right)))gain-=14;
          if(w.hanzi==='研究生'&&/^命|^物|^活/.test(right))gain-=15;
          if(w.hanzi==='你好'&&/^好|^像|^看|^吃|^学|^几/.test(right))gain-=8;
          if(w.hanzi==='个人'&&/[这那几两一三四五六七八九十]$/.test(left))gain-=6;
          if(w.hanzi==='学生'&&/^日|^物|^活/.test(right)&&/学$/.test(left))gain-=7;
          if(w.hanzi==='好吃'&&/^饭/.test(right))gain-=5;
          if(w.hanzi==='马上'&&/^车/.test(right)&&/骑$/.test(left))gain-=8;
          if(w.hanzi==='地方'&&/认真|高兴|慢慢|仔细/.test(left)&&/^便/.test(right))gain-=6;
          if(w.hanzi==='地上'&&/认真|高兴|慢慢|仔细/.test(left))gain-=8;
          if(w.hanzi==='得分'&&/跑|写|说|听|做/.test(left))gain-=8;
          if(w.hanzi==='了不起'&&/做|去|吃|走/.test(left))gain-=5;
          if(w.hanzi==='要是'&&/需|主/.test(left.slice(-1)))gain-=5;
          if(w.hanzi==='长大'&&/^了/.test(right))gain+=4;
        }
        const value=score[j]+gain;
        if(value>=best){best=value;path[i]={w,j}}
      }
      score[i]=best;
    }
    let offset=base;
    for(let i=0;i<n;){
      const {w,j}=path[i], raw=gs.slice(i,j).join(''), end=offset+length(raw);
      if(w){
        const left=a.slice(Math.max(0,i-12),i).join(''),right=a.slice(j,j+12).join('');
        const token=rich(w,offset,end,raw,left,right);
        out.push(token);
      }else{
        const token=blank(offset,end,raw,'unknown'),ch=chars[a[i]];
        if(ch?.pinyin && !ch.pinyin.includes('/')){
          token.pinyin=ch.pinyin;token.syllables=[ch.pinyin];
        }
        token.hanzi=a[i];token.traditional=ch?.traditional||raw;
        out.push(token);
      }
      i=j;offset=end;
    }
  }
  function tokens(text,indonesian=false){
    const a=units(text),out=[];
    let offset=0;
    for(let i=0;i<a.length;){
      const g=a[i];
      let j=i+1;
      if(han.test(g)){
        while(j<a.length&&han.test(a[j]))j++;
        hanRun(a.slice(i,j),offset,out);
        offset=out[out.length-1].end;i=j;continue;
      }
      let kind='other';
      if(/^\s/u.test(g)){
        kind='space';
        while(j<a.length&&/^\s/u.test(a[j]))j++;
      }else if(/^\p{N}/u.test(g)){
        kind='number';
        while(j<a.length&&/^\p{N}/u.test(a[j]))j++;
      }else if(/^\p{L}/u.test(g)){
        kind=indonesian?'unknown':'other';
        while(j<a.length&&!han.test(a[j])&&(/^\p{L}/u.test(a[j])||(/^[-'’]$/.test(a[j])&&/^\p{Script=Latin}/u.test(a[j+1]||''))))j++;
      }else if(/^\p{P}/u.test(g))kind='punctuation';
      const value=a.slice(i,j).join(''),end=offset+length(value);
      const w=indonesian&&kind==='unknown'?id.get(norm(value)):null;
      out.push(w?rich(w,offset,end,value,'','',true):blank(offset,end,value,kind));
      i=j;offset=end;
    }
    // Preserve dictionary readings in meanings. Only alter the spoken syllable
    // in context when a surface-tone rule has an unambiguous trigger.
    for(let i=0;i<out.length;i++){
      const t=out[i],next=out[i+1],prev=out[i-1];
      if(!next || !next.syllables.length)continue;
      const c=t.hanzi,syllable=next.syllables[0].toLowerCase();
      if(!['一','不','个'].includes(c))continue;
      let spoken;
      if(c==='个' && /[这那每几一三两]$/.test(prev?.hanzi||'')) spoken='ge';
      if(c==='不' && /[àèìòùǜ]/.test(syllable))spoken='bú';
      if(c==='不' && next.pinyin==='liǎo' && prev?.hanzi)spoken='bu';
      if(c==='一' && !/第$/.test(prev?.hanzi||'') && !/^[一二三四五六七八九十百千万零]/.test(next.hanzi||'')) {
        if(/[àèìòùǜ]/.test(syllable))spoken='yí';
        if(/[āēīōūǖáéíóúǘǎěǐǒǔǚ]/.test(syllable))spoken='yì';
      }
      if(spoken){t.pinyin=spoken;t.syllables=[spoken]}
    }
    return out;
  }
  function convert(text,script='Hans'){
    return tokens(text).map(t=>(script==='Hant'?t.traditional:t.hanzi)||t.text).join('');
  }
  function pinyin(text){
    let result='',space=false;
    for(const t of tokens(text)){
      if(t.kind==='space'){result+=t.text;space=false;continue}
      if(t.kind==='punctuation'){
        result+=({'。':'.','，':',','！':'!','？':'?','：':':','；':';','、':','})[t.text]||t.text;
        space=!/^[（“‘「『(]$/.test(t.text); continue;
      }
      if(space)result+=' ';
      result+=t.pinyin||t.text;space=true;
    }
    return result;
  }
  // Select an explicit Indonesian meaning, preserving offsets in the target script.
  function readTarget(source,target){
    const ts=tokens(target),word=id.get(norm(source));
    if(ts.length===1 && word?.hanzi===ts[0].hanzi){
      const resolved=rich(word,0,length(target),source.trim(),'','',true);
      if(resolved.meanings.some(m=>m.selected))ts[0]={...resolved,text:target,abbreviation:ts[0].abbreviation};
    }
    return ts;
  }
  const supplements=[...supplemental.values(),zh.get('了')].filter(Boolean).flatMap(w=>lexical(w).examples);
  return {tokens,sourceTokens:text=>tokens(text,true),lookup,chunks,sentences,pinyin,convert,supplements,readTarget};
}
root.TranslatorEngine={create};
})(typeof window==='undefined'?globalThis:window);
