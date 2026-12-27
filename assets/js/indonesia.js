/* Standalone Indonesian lessons for Mandarin speakers. Words from the shared
   vocabulary are resolved at click time. Exercise answers stay in this view. */
(function(){
'use strict';
const md=()=>window.MD||{};
const t=(id,cn)=>md().t?.(id,cn)||id;
const topics=[
  ['Kerja','工作','Kata dasar dan turunannya','词根和派生词',
    'Kerja dapat menyebut kegiatan atau pekerjaan. Imbuhan mengubah fungsi dan siapa yang menjadi fokus.',
    'kerja 可以表示工作。加上不同词缀后，词性、意义和句中突出的对象都可能改变。先看句子要说的是人、工作本身还是动作。',
    [
      ['kerja','工作','kata dasar','词根','Saya pulang kerja pukul lima.','我五点下班。'],
      ['bekerja','工作','ber- + kerja → bekerja','ber- 在 kerja 前变为 be-，表示从事工作','Saya bekerja di pabrik.','我在工厂工作。'],
      ['pekerja','工人、劳动者','pe- + kerja','pe- 指从事工作的人','Para pekerja memakai helm.','工人们戴着安全帽。'],
      ['pekerjaan','工作、职业','pe- + kerja + -an','pe-…-an 构成名词，指工作本身','Saya mencari pekerjaan baru.','我在找新工作。'],
      ['mengerjakan','做、完成','meN- + kerja + -kan','k 脱落，后面直接接任务','Rina sedang mengerjakan tugas.','丽娜正在做作业。'],
      ['dikerjakan','被做、被处理','di- + kerja + -kan','被动形式，任务作主语，动作执行者可用 oleh 引出','Tugas itu dikerjakan oleh Rina.','那份作业是丽娜做的。'],
      ['kerja sama','合作','kerja + sama','名词词组，两个词分开写','Kerja sama ini sangat penting.','这次合作很重要。'],
      ['bekerja sama','合作、协作','bekerja + sama','动词词组，可用 dengan 引出合作对象','Kami bekerja sama dengan tim lain.','我们和其他团队合作。']
    ],
    ['Rina sedang ___ laporan itu.',['pekerja','mengerjakan','dikerjakan'],1,'Rina melakukan tindakan dan laporan menjadi objek.','丽娜是动作执行者，laporan 是宾语，应选主动形式。']],
  ['me-','主动动词','Perubahan bunyi','主动前缀的音变',
    'Awalan meN- dapat berubah menjadi me-, mem-, men-, meng-, meny- atau menge-. Huruf awal p, t, k, s kerap luluh sebelum vokal. Gugus konsonan seperti pr- sering bertahan.',
    '主动动词前缀 meN- 会随词根开头的音发生变化。词首 p、t、k、s 后面接元音时常脱落。pr- 之类的辅音组合通常保留。下面是常见模式，并非适用于每个词。',
    [
      ['melihat','看见','me- + lihat','l 保留','Saya melihat kapal.','我看见一艘船。'],
      ['membaca','阅读','mem- + baca','b 保留','Dia membaca berita.','他在读新闻。'],
      ['memilih','选择','mem- + pilih','p 脱落','Kami memilih rute ini.','我们选择这条路线。'],
      ['menulis','书写','men- + tulis','t 脱落','Saya menulis surat.','我在写信。'],
      ['mengirim','寄送','meng- + kirim','k 脱落','Dia mengirim paket.','他寄了包裹。'],
      ['menyapu','打扫','meny- + sapu','s 脱落','Adik menyapu lantai.','弟弟正在扫地。'],
      ['mengecat','刷漆','menge- + cat','单音节词根常用 menge-','Mereka mengecat dinding.','他们在给墙刷漆。'],
      ['memproses','处理','mem- + proses','词首 pr- 保留','Kami memproses pesanan Anda.','我们正在处理您的订单。']
    ],
    ['Saya ___ surat untuk Ibu.',['mentulis','menulis','metulis'],1,'Tulis menjadi menulis. Huruf t luluh.','tulis 的 t 脱落，成为 menulis。']],
  ['ber- / ter-','活动与状态','Kegiatan, keadaan dan ketidaksengajaan','活动、状态与无意动作',
    'Ber- dapat menyatakan kegiatan atau kepemilikan. Ter- dapat menunjukkan keadaan, kejadian tak sengaja, kemampuan, atau tingkat paling tinggi.',
    'ber- 常用于动作或表示拥有。ter- 可以表示状态、非故意动作、可能性或最高程度。请结合上下文判断。',
    [
      ['berjalan','步行','ber- + jalan','表示动作','Kami berjalan ke kantin.','我们步行去食堂。'],
      ['berambut','长着头发','ber- + rambut','词根以 r 开头，ber- 变为 be-','Dia berambut pendek.','他留着短发。'],
      ['belajar','学习','bel- + ajar','ajar 是特殊形式，需单独记忆','Saya belajar bahasa Indonesia.','我在学习印尼语。'],
      ['terbuka','开着的','ter- + buka','描述状态','Pintunya terbuka.','门开着。'],
      ['tertidur','不知不觉睡着','ter- + tidur','无意间进入某种状态','Dia tertidur di kereta.','他在列车上睡着了。'],
      ['terbaca','看得清、能读出来','ter- + baca','表示能否读出','Tulisan ini masih terbaca.','这些字还看得清。'],
      ['tertinggi','最高的','ter- + tinggi','表示最高程度','Ini gedung tertinggi di kota kami.','这是我们市最高的楼。']
    ],
    ['Pintunya ___ sejak tadi.',['membuka','terbuka','bukakan'],1,'Terbuka menyatakan keadaan pintu.','这里描述门一直开着的状态。']],
  ['di- / di','被动与地点','Awalan dan kata depan','前缀与介词',
    'Awalan pasif di- ditulis serangkai dengan kata kerja. Kata depan di ditulis terpisah dari nama tempat. Tanyakan apa yang dialami benda, lalu di mana peristiwa terjadi.',
    '被动前缀 di- 与动词连写。表示地点的介词 di 和后面的地点分开写。先判断是发生了什么，还是在哪里。',
    [
      ['dikirim','被寄出','di- + kirim','包裹是被寄送的物品','Paket dikirim kemarin.','包裹昨天寄出了。'],
      ['di kantor','在办公室','di + kantor','地点','Dia menunggu di kantor.','他在办公室等。'],
      ['dibuat di sini','在这里制作','di- + buat / di + sini','第一个 di- 是被动前缀，第二个 di 表示地点','Produk ini dibuat di sini.','这个产品在这里生产。'],
      ['saya tulis','我写的','objek + saya + kata kerja dasar','第一人称被动式常把 saya 放在词根前','Surat ini saya tulis kemarin.','这封信是我昨天写的。']
    ],
    ['Buku itu ___ Rina ___ kelas.',['dibaca / di','di baca / di','dibaca / dikelas'],0,'Dibaca memakai awalan. Di kelas adalah keterangan tempat.','dibaca 的 di- 是前缀，di kelas 的 di 表示地点。']],
  ['pe- / ke-','人、事与次序','Pembentuk nomina dan urutan','名词和序数',
    'Pe- atau peN- sering mengacu pada orang atau alat. Ke- dengan bilangan dapat menyatakan urutan. Pasangan ke-…-an sering membentuk nomina abstrak.',
    'pe- 或 peN- 常表示人或工具。ke- 加数字可表示次序。ke-…-an 常构成抽象名词。注意 ke 也可作表示方向的介词，单独书写。',
    [
      ['pembaca','读者','pem- + baca','执行阅读动作的人','Dia pembaca setia majalah ini.','他是这本杂志的忠实读者。'],
      ['penulis','作者','pen- + tulis','t 脱落，表示写作的人','Penulis itu datang hari ini.','那位作者今天来。'],
      ['pemotong','切割工具','pem- + potong','p 脱落，也可指工具','Ini alat pemotong kertas.','这是裁纸工具。'],
      ['kedua','第二','ke- + dua','放在名词后常表示次序，放在名词前也可能表示两者','Kami tinggal di lantai kedua.','我们住在二楼。'],
      ['kemampuan','能力','ke- + mampu + -an','把 mampu 变成名词','Dia punya kemampuan khusus.','他有特殊能力。'],
      ['ke rumah','去家里','ke + rumah','表示方向，分开写','Saya pergi ke rumah teman.','我去朋友家。']
    ],
    ['Dia tinggal di lantai ___.',['ke dua','kedua','berdua'],1,'Awalan ke- pada bilangan tingkat ditulis serangkai.','表示序数时，ke- 和用文字写的数字连写。']],
  ['-kan / -i','动作和对象','Apa yang dipindahkan dan siapa penerimanya','受事与接受者',
    'Pada pasangan tertentu, -kan mengarahkan perhatian ke benda yang dipindahkan dan -i ke penerima atau tempat. Makna imbuhan juga bergantung pada kata dasarnya.',
    '某些成对动词用 -kan 引出被移动的物品，用 -i 引出接收者或地点。其他词根还可能表示使动、代为做事或反复动作，不能机械套用。',
    [
      ['mengirimkan','寄送某物','mengirimkan + benda + kepada + orang','直接宾语是信','Rina mengirimkan surat kepada ibu.','丽娜把信寄给母亲。'],
      ['mengirimi','寄给某人','mengirimi + orang + benda','直接宾语是收件人','Rina mengirimi ibu surat.','丽娜给母亲寄了信。'],
      ['mendudukkan','让某人坐下','mendudukkan + orang','使某人坐下','Ayah mendudukkan anak di kursi.','父亲把孩子抱到椅子上坐好。'],
      ['menduduki','占据、担任','menduduki + tempat / jabatan','后面接位置或职位','Dia menduduki posisi pertama.','他位居第一。'],
      ['membukakan','替某人打开','membukakan + benda + untuk + orang','为他人做事','Saya membukakan pintu untuk tamu.','我为客人开门。']
    ],
    ['Rina ___ ibu surat.',['mengirimi','menduduki','membukakan'],0,'Sesudah mengirimi, sebut penerimanya dahulu.','mengirimi 后面先说接收者 ibu，再说物品 surat。']],
  ['Ragam bahasa','语体','Percakapan dan bentuk baku','正式与日常用语',
    'Pilih bentuk baku saat menulis surat resmi. Bentuk santai dapat dipakai dengan teman dekat. Kata ganti dan sapaan juga menyesuaikan hubungan penutur.',
    '写正式邮件宜用规范形式。熟人之间的说法较随意。请根据双方关系、场合和地区选择称呼。',
    [
      ['saya / aku','我','netral / akrab','saya 较通用，aku 常用于熟人或亲密语境','Saya ingin bertanya.','我想请教一下。'],
      ['tidak / nggak','不','baku / lisan santai','nggak 多用于非正式口语','Aku nggak kerja hari ini.','我今天不上班。'],
      ['sudah / udah','已经','baku / lisan santai','udah 常用于聊天','Kamu udah makan?','你吃饭了吗？'],
      ['izin / ijin','许可','baku / ejaan tidak baku','正式写作使用 izin','Saya ingin meminta izin.','我想请个假。'],
      ['praktik / praktek','实践、实习','baku / ejaan tidak baku','规范拼写是 praktik','Kami mengikuti praktik kerja.','我们参加实习。']
    ],
    ['Bentuk baku untuk surat resmi',['ijin','izhin','izin'],2,'Gunakan ejaan izin dalam surat resmi.','正式信件应使用规范拼写 izin。']],
  ['Makna','词义辨析','Padanan dan lawan kata dalam konteks','语境中的近义词与反义词',
    'Bandingkan contoh dalam konteks pekerjaan dan transaksi. Dekat makna belum tentu sama pemakaiannya.',
    '近义词未必能在所有语境互换。反义或相对关系也需结合语境理解。',
    [
      ['pekerjaan','工作','pekerjaan ≈ profesi','pekerjaan 可以泛指职业，也可指一项任务','Pekerjaan ini belum selesai.','这项工作还没有完成。'],
      ['profesi','职业','pekerjaan ≈ profesi','profesi 主要指需要一定专业能力的职业','Apa profesi Anda?','您的职业是什么？'],
      ['kerja sama','合作','kerja sama ≈ kolaborasi','泛指双方合作','Kami menjalin kerja sama.','我们建立合作关系。'],
      ['kolaborasi','协作','kerja sama ≈ kolaborasi','强调共同开展项目或创作','Kolaborasi ini menghasilkan lagu baru.','这次合作创作出一首新歌。'],
      ['bekerja','工作','bekerja ↔ menganggur','在就业语境中表示有工作','Dia bekerja di toko.','他在商店工作。'],
      ['menganggur','失业、待业','bekerja ↔ menganggur','在就业语境中表示没有工作','Dia sudah menganggur tiga bulan.','他已经失业三个月了。'],
      ['menerima','接受','menerima ↔ menolak','表达接受某项邀请','Ia menerima undangan itu.','他接受了邀请。'],
      ['menolak','拒绝','menerima ↔ menolak','表达拒绝某项邀请','Ia menolak undangan itu.','他拒绝了邀请。']
    ],
    ['Lawan kata menerima dalam konteks undangan',['menolak','mengundang','mengirim'],0,'Menolak undangan berarti tidak menerima ajakannya.','在邀请这个语境中，menolak 是拒绝邀请。']]
];
const conversations=[
  ['Di kantor','在办公室',[
    ['A','Selamat pagi, Bu. Boleh saya bertanya?','女士，早上好。我可以请教一下吗？'],
    ['B','Tentu. Ada yang bisa saya bantu?','当然。有什么可以帮你的吗？'],
    ['A','Kapan laporan ini harus selesai?','这份报告什么时候要完成？'],
    ['B','Tolong kirim sebelum pukul tiga sore.','请在下午三点前发过来。']
  ]],
  ['Bertemu teman','朋友见面',[
    ['A','Kamu kerja di mana sekarang?','你现在在哪里工作？'],
    ['B','Aku kerja di pabrik dekat sini.','我在这附近的工厂工作。'],
    ['A','Nanti kita makan bareng, yuk!','等会儿一起吃饭吧！'],
    ['B','Boleh. Aku selesai jam lima.','好啊，我五点下班。']
  ]],
  ['Di toko','在商店',[
    ['A','Permisi, berapa harga tas ini?','打扰一下，这个包多少钱？'],
    ['B','Seratus ribu rupiah.','十万印尼盾。'],
    ['A','Bisa kurang sedikit?','可以便宜一点吗？'],
    ['B','Bisa. Sembilan puluh ribu, ya.','可以，九万吧。']
  ]]
];
function node(name,cls,...content){
  const n=document.createElement(name);n.className=cls;
  for(const c of content)if(c)n.append(c);
  return n;
}
const div=(cls,...kids)=>node('div',cls,...kids);
const p=s=>node('p','',s);
const muted=s=>node('p','dt-muted',s);
const title=s=>node('h3','dt-title',s);
const row=(...kids)=>div('dt-row',...kids);
const tag=s=>node('span','dt-label',s);
function button(label,click,style=''){
  const b=node('button','dt-btn '+style,label);b.type='button';b.addEventListener('click',click);return b;
}
function play(s){
  if(!md().speak)return null;
  const b=button(t('Dengarkan','听发音'),()=>md().speak(s,'id-ID'),'dt-filter');
  b.setAttribute('aria-label',b.textContent+' · '+s);return b;
}
function exercise(q){
  const [sentence,choices,key,id,cn]=q;
  const prompt=t('Pilih jawaban yang tepat','请选择正确答案');
  const msg=div('dt-stack');msg.setAttribute('aria-live','polite');
  const buttons=choices.map((answer,i)=>button(answer,()=>{
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const ok=i===key;
    msg.replaceChildren(node('b',ok?'dt-good':'dt-wrong',ok?t('Benar','正确'):t('Coba lagi','请再试一次')),p(t(id,cn)));
    if(ok&&sentence.includes('___')){
      let j=0;
      const words=answer.split(' / ');
      const final=sentence.replace(/___/g,()=>words[j++]);
      msg.append(row(final,play(final)));
    }
  }));
  return div('dt-box',title(prompt),p(sentence),row(...buttons),msg);
}
function render(host){
  const tabs=node('nav','dt-tabs'),panel=div('dt-stack');
  tabs.setAttribute('aria-label',t('Topik bahasa Indonesia','印尼语主题'));
  let buttons=[];
  function show(i){
    panel.replaceChildren();
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const selected=buttons[i];
    tabs.scrollLeft=Math.max(0,selected.offsetLeft-(tabs.clientWidth-selected.offsetWidth)/2);
    if(i===topics.length){
      const lines=conversations.map(([id,cn,pairs])=>div('dt-box',title(t(id,cn)),...pairs.map(([speaker,sentence,zh])=>div('dt-sense',row(tag(speaker),node('b','',sentence),play(sentence)),muted(zh)))));
      panel.append(div('dt-columns',...lines));return;
    }
    const [id,cn,theme,themeCn,rule,ruleCn,forms,q]=topics[i];
    panel.append(div('dt-box',title(t(theme,themeCn)),p(t(rule,ruleCn))));
    const cards=forms.map(([word,gloss,formula,note,sentence,translation])=>{
      const card=div('dt-box',row(node('strong','dt-meaning',word),tag(gloss)),div('dt-formula',formula),p(note),div('dt-sense',row(sentence,play(sentence)),muted(translation)));
      const entry=md().find?.(gloss);
      if(entry)card.append(row(button(t('Lihat di kamus','查看词典')+' · '+gloss,()=>md().open(entry),'dt-filter')));
      return card;
    });
    panel.append(div('dt-columns',...cards),exercise(q));
  }
  buttons=[...topics,['Percakapan','日常会话']].map(([id,cn],i)=>button(t(id,cn)===id?id:(id.includes('-')?id+' '+cn:cn),()=>show(i),'dt-tab'));
  tabs.append(...buttons);
  const intro=div('dt-head dt-stack',node('h2','',t('Belajar bahasa Indonesia','学习印尼语')),muted(t('Pelajari bentuk kata, bandingkan contoh, lalu coba latihan di bawah setiap topik.','先看词根和词缀，再听例句。每个语法主题末尾都有一道自测题。')));
  host.replaceChildren(div('dt-view dt-stack',intro,tabs,panel));show(0);
}
window.Indo={render};
})();
