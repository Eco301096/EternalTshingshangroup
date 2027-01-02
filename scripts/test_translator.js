'use strict';
// Offline acceptance tests. Expected readings and meanings are deliberately
// separate from the runtime lexicon and translation memory.
const assert = require('node:assert/strict');
global.window = global;
global.fetch = () => { throw Error('Unexpected network request during local analysis'); };
require('../assets/js/search');
require('../data/vocabulary-data');
require('../data/vocabulary-usage-complete');
require('../assets/js/translator-grammar');
require('../assets/js/translator-engine');
require('../assets/js/translator-analysis');
const chars = require('../data/characters.json');
const index = VocabIndex.build(TSINGSHAN_VOCAB_DATA.vocabulary,require('../data/advanced.json'),chars);
index.hydrate(TSINGSHAN_VOCAB_USAGE);
const analysis = TranslationAnalysis.create(index,chars);
const lang = analysis.lang;
const count = text => Array.from(text).length;
const reverse = {direction:'id-zh'};
const selected = t => t.meanings.find(m => m.selected);
const token = (s,h) => {
  const found = lang.tokens(s).filter(t => t.hanzi===h);
  assert.equal(found.length,1,s+' / '+h);
  return found[0];
};
function checkRanges(s,items,field='text'){
  const chars = Array.from(s);
  let pos = 0;
  for(const item of items){
    assert.equal(item.start,pos);
    assert.ok(Number.isInteger(item.end) && item.end>pos && item.end<=chars.length);
    assert.equal(item[field],chars.slice(pos,item.end).join(''));
    pos = item.end;
  }
  assert.equal(pos,chars.length);
  assert.equal(items.map(t=>t[field]).join(''),s);
}

// Every original headword is an exact, unsplit match. This is a structural
// check, not an assertion of naturalness for all example sentences.
assert.equal(index.list.length,8921);
const sourceIds = new Set();
for(const w of index.list){
  const s=w.hanzi, tokens=lang.tokens(s);
  checkRanges(s,tokens);
  assert.equal(tokens.length,1,s);
  const t=tokens[0];
  assert.equal(t.hanzi,s);
  assert.equal(t.wordId,w.id,s);
  for(const {id} of w.sources){
    assert.ok(t.sources.includes(id),s+' / '+id);
    sourceIds.add(id);
  }
  assert.equal(lang.lookup(s),w.indonesia.replaceAll(' / ',' atau '),s);
  assert.ok(t.pinyin && t.syllables.length && t.wordType && t.meanings.length,s);
  assert.equal(t.syllables.join(''),t.pinyin.replace(/[\s'’·-]/g,''),s);
  for(const m of t.meanings){
    assert.ok(m.idText && m.wordType && m.pinyin && t.sources.includes(m.source),s);
    assert.ok(t.examples.some(e=>e.sense===m.id && e.zh && e.pinyin && e.idText),s);
  }
  assert.equal(t.hskLevel,null,s);
  assert.equal(t.hskVersion,null,s);
}
assert.equal(sourceIds.size,10633); // 10,601 HSK + 32 existing supplementary IDs

// Twenty distinct, evenly spaced lemmas per original level group. Pin one
// valid reading and a translation fragment, allowing fuller definitions.
const samples = {
  HSK1:[
    '爱|ài|mencintai','不|bù|tidak','点|diǎn|pukul','多|duō|banyak','个|gè|bilangan',
    '很|hěn|sangat','九|jiǔ|sembilan','了|le|perubahan keadaan','没关系|méi guānxi|tidak apa-apa','呢|ne|menanyakan balik',
    '七|qī|tujuh','三|sān|tiga','时候|shíhou|waktu','四|sì|empat','喂|wèi|memberi makan',
    '先生|xiānsheng|Bapak','星期|xīngqī|pekan','椅子|yǐzi|kursi','这|zhè|ini','坐|zuò|duduk'
  ],
  HSK2:[
    '吧|ba|saran','宾馆|bīnguǎn|hotel','打篮球|dǎ lánqiú|bermain basket','对|duì|benar','公共汽车|gōnggòng qìchē|bus',
    '红|hóng|merah','进|jìn|masuk','可以|kěyǐ|boleh','路|lù|jalan','面条|miàntiáo|mi',
    '便宜|piányi|murah','让|ràng|mengizinkan','手表|shǒubiǎo|jam tangan','题|tí|soal','问|wèn|bertanya',
    '姓|xìng|nama keluarga','也|yě|juga','游泳|yóuyǒng|berenang','找|zhǎo|mencari','左边|zuǒbian|kiri'
  ],
  HSK3:[
    '阿姨|āyí|bibi','被|bèi|pasif','超市|chāoshì|supermarket','当然|dāngrán|tentu','耳朵|ěrduo|telinga',
    '根据|gēnjù|berdasarkan','后来|hòulái|kemudian','季节|jìjié|musim','解决|jiějué|mengatasi','裤子|kùzi|celana',
    '绿|lǜ|hijau','努力|nǔlì|berusaha keras','秋|qiū|musim gugur','舒服|shūfu|nyaman','头发|tóufa|rambut',
    '洗澡|xǐzǎo|mandi','要求|yāoqiú|permintaan','用|yòng|menggunakan','只有|zhǐyǒu|hanya jika','作业|zuòyè|pekerjaan rumah'
  ],
  HSK4:[
    '爱情|àiqíng|cinta','部分|bùfen|bagian','错误|cuòwù|kesalahan','堵车|dǔchē|macet','改变|gǎibiàn|mengubah',
    '国籍|guójí|kewarganegaraan','即使|jíshǐ|sekalipun','节约|jiéyuē|menghemat','可怜|kělián|patut dikasihani','俩|liǎ|dua orang',
    '年龄|niánlíng|usia','穷|qióng|miskin','失败|shībài|gagal','速度|sùdù|kecepatan','推|tuī|mendorong',
    '小说|xiǎoshuō|novel','邀请|yāoqǐng|mengundang','语法|yǔfǎ|tata bahasa','职业|zhíyè|profesi','座位|zuòwèi|tempat duduk'
  ],
  HSK5:[
    '哎|āi|hei','不足|bùzú|tidak cukup','丑|chǒu|jelek','道理|dàolǐ|alasan','肥皂|féizào|sabun',
    '姑娘|gūniang|gadis','糊涂|hútu|bingung','建筑|jiànzhù|bangunan','看不起|kàn bu qǐ|meremehkan','龙|lóng|naga',
    '农村|nóngcūn|pedesaan','轻视|qīngshì|meremehkan','设施|shèshī|fasilitas','甩|shuǎi|mengayunkan','退步|tuìbù|kemunduran',
    '现实|xiànshí|kenyataan','阳台|yángtái|balkon','乐器|yuèqì|alat musik','中心|zhōngxīn|pusat','作文|zuò wén|karangan'
  ],
  HSK6:[
    '挨|āi|berdekatan','别扭|bièniu|canggung','诚挚|chéngzhì|tulus','捣乱|dǎo luàn|membuat kacau','方针|fāngzhēn|pedoman',
    '公关|gōngguān|hubungan masyarakat','花蕾|huālěi|kuncup','鉴定|jiàndìng|pemeriksaan ahli','看待|kàndài|memandang','留恋|liúliàn|berat meninggalkan',
    '农历|nónglì|kalender tradisional','潜力|qiánlì|potensi','捎|shāo|membawakan','私自|sīzì|tanpa izin','椭圆|tuǒyuán|oval',
    '响应|xiǎngyìng|menanggapi','演变|yǎnbiàn|berubah','蕴藏|yùncáng|tersembunyi','制服|zhìfú|seragam','做主|zuòzhǔ|keputusan'
  ],
  'HSK7-9':[
    '挨家挨户|āijiā-āihù|rumah ke rumah','不准|bùzhǔn|dilarang','喘|chuǎn|terengah-engah','定金|dìngjīn|uang tanda jadi','孵化|fūhuà|menetaskan',
    '归来|guīlái|kembali','汇聚|huìjù|berkumpul','接手|jiēshǒu|mengambil alih','空难|kōngnàn|kecelakaan pesawat','炉子|lúzi|tungku',
    '念头|niàntou|gagasan','窃取|qièqǔ|mencuri','少女|shàonǚ|gadis remaja','顺心|shùnxīn|sesuai keinginan','土生土长|tǔshēng-tǔzhǎng|lahir dan besar',
    '下令|xiàlìng|memerintahkan','驯|xùn|menjinakkan','尤为|yóuwéi|terutama','直观|zhíguān|mudah dipahami','做证|zuòzhèng|kesaksian'
  ]
};
const seen = new Set();
for(const [level,words] of Object.entries(samples)){
  assert.equal(words.length,20);
  for(const sample of words){
    const [s,pinyin,gloss] = sample.split('|');
    const a = analysis.analyze(s,{mode:'word'}), t=a.tokens[0];
    assert.equal(index.ids.get(t.wordId)?.level,level,s);
    assert.equal(t.pinyin,pinyin,s);
    assert.ok(a.translation.includes(gloss),s+' / '+a.translation);
    assert.equal(analysis.plan(a).length,0,s);
    seen.add(s);
  }
}
assert.equal(seen.size,140);
assert.match(lang.lookup('愛護'),/merawat/);
assert.doesNotMatch(lang.lookup('爱护'),/merokok|meyakinkan/i);

// First 25 sources are frozen from the Stage 0 baseline, including the typo,
// a traditional variant and two texts with line breaks.
const probes = [
  ['他是植物学家。','Dia seorang ahli botani.'],
  ['环保很重要。','Menjaga lingkungan sangat penting.'],
  ['我们坐高铁去上海。','Kami naik kereta cepat ke Shanghai.'],
  ['交管部门发布了通知。','Pihak pengelola lalu lintas mengeluarkan pemberitahuan.'],
  ['她是我的粉丝。','Dia penggemar saya.'],
  ['这碗粉丝很好吃。','Soun dalam mangkuk ini enak sekali.'],
  ['我在银行工作。','Saya bekerja di bank.'],
  ['这样做行吗？','Bolehkah saya melakukannya seperti ini?'],
  ['这个包很重。','Tas ini berat.'],
  ['请重新说一遍。','Tolong katakan sekali lagi.'],
  ['他跑得很快。','Dia berlari sangat cepat.'],
  ['我得走了。','Saya harus pergi sekarang.'],
  ['他得了第一名。','Dia meraih juara pertama.'],
  ['她认真地听。','Dia menyimak dengan saksama.'],
  ['地上有水。','Ada air di lantai.'],
  ['我了解她。','Saya mengenal dia dengan baik.'],
  ['我吃饭让后洗澡。','Saya makan, lalu mandi.'],
  ['我吃饭，然后洗澡。','Saya makan, lalu mandi.'],
  ['他做事总是半途而废。','Dia selalu berhenti di tengah jalan saat mengerjakan sesuatu.'],
  ['我愛學中文。','Saya suka belajar bahasa Mandarin.'],
  ['货，货！','Barang, barang!'],
  ['🌏我爱你。\r\n你呢？','🌏Aku mencintaimu.\r\nKalau kamu?'],
  ['Saya penggemar beratnya.','我是他的铁杆粉丝。'],
  ['Di mana stasiun kereta cepat?','高铁站在哪里？'],
  ['我们上了高铁。\n她是植物学家。','Kami sudah naik kereta cepat.\nDia seorang ahli botani.']
];
assert.equal(probes.length,25);
const extra = [
  ['Rendam soun sampai lunak.','把粉丝泡软。'],
  ['我昨天去学校了。','Kemarin saya pergi ke sekolah.'],
  ['我先喝水，然后出门。','Saya minum air dulu, lalu berangkat.'],
  ['下雨了。','Hujan mulai turun.'],
  ['我得去上班了。','Saya harus berangkat kerja sekarang.'],
  ['这棵树开始结果了。','Pohon ini mulai berbuah.'],
  ['结果出来了。','Hasilnya sudah keluar.'],
  ['东西在哪儿？','Di mana barangnya?'],
  ['这条路是东西走向。','Jalan ini membentang dari timur ke barat.'],
  ['你吃饭了吗？','Kamu sudah makan?'],
  ['我喜欢吃粉丝。','Saya suka makan soun.'],
  ['粉丝们在门口等她。','Para penggemar menunggunya di depan pintu.'],
  ['这条高铁去年通车了。','Jalur kereta cepat ini mulai beroperasi tahun lalu.'],
  ['他得奖了。','Dia meraih penghargaan.'],
  ['我每天都走路。','Saya berjalan kaki setiap hari.'],
  ['我去不了。','Saya tidak bisa pergi.']
];
function exercise(s,target,opts){
  const a=analysis.analyze(s,opts);
  assert.equal(a.text,s);
  checkRanges(s,lang.sourceTokens(s));
  checkRanges(s,a.rows,'source');
  checkRanges(a.chinese,a.tokens);
  assert.equal(a.translation,target,s);
  assert.ok(a.complete,s);
  assert.equal(analysis.plan(a).length,0,s);
  return a;
}
let reverseCount = 0;
for(const [s,t] of probes.concat(extra)){
  const fromChinese=/\p{Script=Han}/u.test(s);
  exercise(s,t,fromChinese?{}:reverse);
  // Do not require reverse translation to reintroduce errors or deduce
  // gender from the Indonesian pronoun "dia" when both choices are valid.
  if(s.includes('让后') || s.includes('她是植物学家')) continue;
  exercise(t,lang.convert(s,'Hans'),fromChinese?reverse:{});
  reverseCount++;
}

for(const [s,h,reading,sense] of [
  ['我在银行工作。','银行','yínháng','bank'], ['这样做行吗？','行','xíng','boleh'],
  ['这个包很重。','重','zhòng','berat'], ['请重新说一遍。','重新','chóngxīn','kembali'],
  ['他跑得很快。','得','de','pelengkap'], ['我得去上班了。','得','děi','harus'],
  ['他得了第一名。','得','dé','memperoleh'], ['他得奖了。','得奖','déjiǎng','penghargaan'],
  ['她认真地听。','地','de','menghubungkan'], ['地上有水。','地','dì','tanah'],
  ['下雨了。','了','le','keadaan baru'], ['我了解她。','了解','liǎojiě','memahami'],
  ['东西在哪儿？','东西','dōngxi','barang'], ['这条路是东西走向。','东西','dōngxī','timur dan barat'],
  ['结果出来了。','结果','jiéguǒ','hasil'], ['这棵树开始结果了。','结果','jiēguǒ','berbuah'],
  ['我们坐高铁去上海。','高铁','gāotiě','kereta cepat'], ['这条高铁去年通车了。','高铁','gāotiě','jalur kereta cepat'],
  ['这种袋子更环保。','环保','huánbǎo','ramah lingkungan'], ['环保很重要。','环保','huánbǎo','perlindungan']
]){
  const t=token(s,h);
  assert.equal(t.pinyin,reading,s);
  assert.ok(selected(t)?.idText.includes(sense),s);
}
assert.equal(selected(token('我们坐高铁去上海。','高铁')).idText,'kereta cepat');
const ambiguous=token('粉丝','粉丝');
assert.deepEqual(ambiguous.meanings.map(m=>m.idText).sort(),['penggemar','soun']);
assert.equal(selected(ambiguous),undefined);
for(const [s,meaning,id] of [
  ['Saya penggemar beratnya.','penggemar','hsk79-1169'],['Rendam soun sampai lunak.','soun','hsk79-1168']
]){
  const result = analysis.analyze(s,reverse);
  for(const t of [lang.sourceTokens(meaning)[0],result.tokens.find(t=>t.hanzi==='粉丝')]){
    assert.equal(selected(t)?.idText,meaning,s);
    assert.equal(t.wordId,id,s);
    assert.ok(t.examples.some(e=>e.sense===id && e.idText.toLowerCase().includes(meaning)));
  }
  assert.equal(lang.lookup(meaning,'id-zh'),'粉丝');
  for(const script of ['Hans','Hant']){
    const a=exercise(meaning,script==='Hans'?'粉丝':'粉絲',{...reverse,script,mode:'word'});
    assert.equal(a.tokens[0].wordId,id);
    assert.equal(selected(a.tokens[0]).idText,meaning);
  }
}
const spaced=exercise('  sohun  ','  粉丝  ',{...reverse,mode:'word'});
assert.equal(selected(spaced.tokens[1]).idText,'soun');
for(const [short,full,pinyin] of [['高铁','高速铁路','gāotiě'],['交管','交通管理','jiāoguǎn'],['环保','环境保护','huánbǎo']]){
  const t=token(short,short);
  assert.equal(t.kind,'abbreviation');
  assert.equal(t.abbreviation.full,full);
  assert.equal(t.pinyin,pinyin);
  assert.equal(t.wordId,null);
  assert.equal(t.hskLevel,null);
  assert.ok(t.abbreviation.idText && t.abbreviation.pinyin);
}
const botanist=token('他是植物学家。','植物学家');
assert.deepEqual(botanist.components.map(c=>c.hanzi),['植物学','植物']);
assert.equal(botanist.pinyin,'zhíwùxuéjiā');
assert.equal(token('他做事总是半途而废。','半途而废').kind,'idiom');
assert.equal(lang.pinyin('我吃饭，然后洗澡。'),'wǒ chīfàn, ránhòu xǐzǎo.');
for(const [s,spoken,base] of [['不去','bú','bù'],['一遍','yí','yī']]){
  const t=lang.tokens(s)[0];
  assert.equal(t.pinyin,spoken);
  assert.equal(t.meanings[0].pinyin,base);
}
assert.equal(lang.convert('我愛學中文。高鐵站在哪裡？','Hans'),'我爱学中文。高铁站在哪里？');
exercise('Saya makan, lalu mandi.','我吃飯，然後洗澡。',{...reverse,script:'Hant'});
const typo = analysis.analyze('我吃饭让后洗澡。');
assert.equal(typo.chinese,'我吃饭让后洗澡。');
assert.equal(typo.preview,'我吃饭，然后洗澡。');
assert.deepEqual(typo.previewTranslation,['Saya makan, lalu mandi.']);
assert.deepEqual(typo.corrections.map(c=>[c.start,c.end,c.replacement,c.severity]),[[3,3,'，','suggestion'],[3,5,'然后','error']]);
for(const s of ['我吃饭，然后洗澡。','我昨天去学校了。']){
  const a=analysis.analyze(s);
  assert.equal(a.preview,s);
  assert.deepEqual(a.corrections,[]);
}
assert.equal(analysis.analyze('我去学校明天。').preview,'我明天去学校。');
assert.ok(analysis.analyze('Saya makan, lalu mandi.',reverse).patterns.some(p=>p.side==='target' && p.pattern.includes('然后')));

// Whole-text and grapheme invariants for arbitrary original Unicode.
const mixed='Dr. Rina pergi ke Jl. Hijau No. 3. Harganya 12.50. “走吧！”\r\n好。';
assert.deepEqual(lang.sentences(mixed),['Dr. Rina pergi ke Jl. Hijau No. 3. ','Harganya 12.50. ','“走吧！”\r\n','好。']);
const unicode='  陈翔  Mu\u0308ller e\u0301 １２月7日 \t貨，貨！！\r\n𠀀\u{E0100}🌈👩‍💻🇮🇩\n';
const graphemes=new Intl.Segmenter('zh',{granularity:'grapheme'});
function checkChunks(s,n){
  const edges = new Set(Array.from(graphemes.segment(s),g=>g.index));
  edges.add(s.length);
  let at=0;
  const chunks=lang.chunks(s,n);
  assert.equal(chunks.join(''),s);
  for(const part of chunks){
    assert.ok(part && count(part)<=n);
    at+=part.length;
    assert.ok(edges.has(at),'A grapheme was split');
  }
  return chunks;
}
for(let n=3;n<=32;n++)checkChunks(unicode,n);
for(const n of [1499,1500,1501]){
  const s='我'.repeat(n-1)+'🌏';
  assert.equal(checkChunks(s,1500).length,Math.ceil(n/1500));
  checkRanges(s,lang.tokens(s));
}
const story='我在银行工作。\r\n我们坐高铁去上海。'.repeat(100);
assert.ok(count(story)>1500);
exercise(story,'Saya bekerja di bank.\r\nKami naik kereta cepat ke Shanghai. '.repeat(100).trim(),{mode:'paragraph'});
for(const s of [story,unicode.repeat(40),'  ','','货，货！',' <a>你好</a> ', '𠀀']){
  checkRanges(s,lang.tokens(s));
  checkRanges(s,lang.sourceTokens(s));
  assert.equal(lang.sentences(s).join(''),s);
  checkChunks(s,1500);
}
assert.equal(lang.tokens('货，货！').filter(t=>t.hanzi==='货').length,2);
assert.equal(lang.tokens('𠀀')[0].kind,'unknown');
assert.equal(analysis.analyze('𠀀').translation,null);
assert.equal(analysis.analyze('XyzzyUnlistedID',reverse).translation,null);
for(const bad of ['\ud800','\udfff','甲\ud800乙']){
  assert.throws(()=>lang.tokens(bad),TypeError);
  assert.throws(()=>lang.chunks(bad),TypeError);
}
for(const bad of [0,1501,1.5])assert.throws(()=>lang.chunks('好',bad),RangeError);
assert.throws(()=>lang.chunks('👩‍💻',2),RangeError);
console.log('OK · '+index.list.length+' lema · '+sourceIds.size+' ID sumber · '+seen.size+' pemeriksaan arti dan bacaan · '+probes.length+' teks acuan + '+extra.length+' tambahan · '+reverseCount+' terjemahan balik · rentang Unicode dan cerita '+count(story)+' karakter');
