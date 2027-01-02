/* Small, offline Mandarin usage guide. Operates on the current text only.
   Rules deliberately cover narrow, well-attested constructions. A missing
   finding is not a certificate of correctness. Positions count code points. */
(function (root) {
  'use strict';

  const patterns = new Map();
  const pairs = [];
  function teach(id, pattern, explanation, ...rows) {
    const examples = rows.map(([zh,pinyin,idText]) => {
      pairs.push([zh,idText]);
      return {zh,pinyin,idText};
    });
    patterns.set(id, {pattern,explanation,examples});
  }

  teach('sequence', 'A，然后 B', '然后 (ránhòu) berarti “lalu”. Kegiatan A terjadi lebih dahulu. 先 di depan A dapat memperjelas urutannya.',
    ['我吃饭，然后洗澡。','Wǒ chīfàn, ránhòu xǐzǎo.','Saya makan, lalu mandi.'],
    ['她先洗手，然后吃饭。','Tā xiān xǐ shǒu, ránhòu chīfàn.','Dia mencuci tangan dahulu, lalu makan.']);
  teach('time', 'Subjek + waktu + kegiatan', 'Hari atau waktu biasanya mendahului kegiatan. Keterangan waktu juga bisa mengawali kalimat jika waktunya ingin ditekankan.',
    ['我明天去学校。','Wǒ míngtiān qù xuéxiào.','Besok saya pergi ke sekolah.'],
    ['昨天我在家休息。','Zuótiān wǒ zài jiā xiūxi.','Kemarin saya beristirahat di rumah.']);
  teach('location', '在 + tempat + kegiatan', '在 (zài) menunjukkan tempat berlangsungnya kegiatan. Letakkan tempatnya sebelum kegiatan. Untuk menunjukkan tempat tinggal, 住在 + tempat juga wajar.',
    ['我在银行工作。','Wǒ zài yínháng gōngzuò.','Saya bekerja di bank.'],
    ['她在图书馆看书。','Tā zài túshūguǎn kàn shū.','Dia membaca buku di perpustakaan.']);
  teach('have', 'Subjek + 没有 + benda', 'Gunakan 没有 (méiyǒu) untuk menyatakan tidak memiliki sesuatu. Bentuk pendeknya adalah 没.',
    ['我没有钱。','Wǒ méiyǒu qián.','Saya tidak punya uang.'],
    ['他没有时间。','Tā méiyǒu shíjiān.','Dia tidak punya waktu.']);
  teach('past', 'Subjek + 没（有）+ kegiatan', '没 (méi) menandai kegiatan yang tidak terjadi. Hilangkan 了 yang semata-mata menandai selesainya kegiatan. 了 penanda perubahan keadaan memiliki fungsi lain.',
    ['我昨天没去学校。','Wǒ zuótiān méi qù xuéxiào.','Kemarin saya tidak pergi ke sekolah.'],
    ['她还没吃饭。','Tā hái méi chīfàn.','Dia belum makan.']);
  teach('comparison', 'A + 比 + B + sifat', '比 (bǐ) memperkenalkan pembanding. Sifat langsung mengikuti B. Untuk menyatakan selisih yang besar, gunakan 得多 setelah sifat.',
    ['我比他高。','Wǒ bǐ tā gāo.','Saya lebih tinggi darinya.'],
    ['今天比昨天热得多。','Jīntiān bǐ zuótiān rè de duō.','Hari ini jauh lebih panas daripada kemarin.']);
  teach('quantity', 'Bilangan + penggolong + benda', 'Gunakan penggolong yang sesuai. 本 (běn) untuk buku, 张 (zhāng) untuk benda datar seperti tiket dan 个 (gè) untuk banyak benda umum.',
    ['我买了两本书。','Wǒ mǎi le liǎng běn shū.','Saya membeli dua buku.'],
    ['请给我一张票。','Qǐng gěi wǒ yì zhāng piào.','Tolong beri saya satu tiket.']);
  teach('manner', 'Keterangan cara + 地 + kegiatan', '地 dibaca ringan (de) saat menghubungkan cara dengan tindakan yang mengikutinya. 地 yang berarti tanah dibaca dì.',
    ['她认真地听。','Tā rènzhēn de tīng.','Dia menyimak dengan saksama.'],
    ['他高兴地笑了。','Tā gāoxìng de xiào le.','Dia tertawa gembira.']);
  teach('degree', 'Kegiatan + 得 + pelengkap', '得 (de) menghubungkan tindakan dengan keterangan tentang bagaimana tindakan itu dilakukan. Baca děi jika artinya “harus” dan dé jika artinya “memperoleh”.',
    ['他跑得很快。','Tā pǎo de hěn kuài.','Dia berlari sangat cepat.'],
    ['你说得很清楚。','Nǐ shuō de hěn qīngchu.','Kamu berbicara dengan sangat jelas.']);
  teach('modifier', 'Penerang + 的 + benda', '的 (de) menghubungkan pemilik atau ciri dengan benda yang diterangkan. Untuk kerabat dekat, 的 sering dihilangkan.',
    ['这是我的书。','Zhè shì wǒ de shū.','Ini buku saya.'],
    ['她有一双漂亮的眼睛。','Tā yǒu yì shuāng piàoliang de yǎnjing.','Matanya indah.']);
  teach('progressive', '（正）在 + kegiatan', '在 atau 正在 menunjukkan tindakan yang sedang berlangsung. 再 (zài) berarti “lagi” atau menandai langkah berikutnya.',
    ['他正在吃饭。','Tā zhèngzài chīfàn.','Dia sedang makan.'],
    ['我在看书。','Wǒ zài kàn shū.','Saya sedang membaca buku.']);
  teach('repeat', '再 + kegiatan + 一遍', '再 (zài) menandai pengulangan yang diminta atau belum terjadi. 一遍 berarti melakukan sesuatu sekali dari awal sampai akhir.',
    ['请再说一遍。','Qǐng zài shuō yí biàn.','Tolong ulangi sekali lagi.'],
    ['我们再读一遍吧。','Wǒmen zài dú yí biàn ba.','Mari kita baca sekali lagi.']);
  teach('question', 'Pernyataan + 吗？', '吗 (ma) di akhir membentuk pertanyaan ya atau tidak. Jika kalimat sudah menanyakan pilihan dengan bentuk seperti 去不去, biasanya cukup pakai salah satu pola.',
    ['你是学生吗？','Nǐ shì xuésheng ma?','Apakah kamu pelajar?'],
    ['你明天来不来？','Nǐ míngtiān lái bu lái?','Besok kamu datang atau tidak?']);
  teach('modal', 'Subjek + 得 + kegiatan', '得 (děi) menyatakan keharusan. Kata kerja sesudahnya menjelaskan apa yang perlu dilakukan.',
    ['我得走了。','Wǒ děi zǒu le.','Saya harus pergi sekarang.'],
    ['你得早点睡。','Nǐ děi zǎodiǎn shuì.','Kamu harus tidur lebih awal.']);
  teach('result', '得 + 了 + hasil', '得 (dé) berarti memperoleh. Di sini 了 menandai bahwa hasil itu sudah dicapai.',
    ['他得了第一名。','Tā dé le dì-yī míng.','Dia meraih juara pertama.'],
    ['她得了满分。','Tā dé le mǎnfēn.','Dia mendapat nilai penuh.']);
  teach('completed', 'Kegiatan + 了 + objek', '了 (le) setelah kata kerja menandai tindakan sebagai satu kejadian yang sudah terlaksana. Waktu kejadiannya ditentukan oleh konteks.',
    ['我买了一本书。','Wǒ mǎi le yì běn shū.','Saya membeli sebuah buku.'],
    ['我们上了高铁。','Wǒmen shàng le gāotiě.','Kami sudah naik kereta cepat.']);
  teach('change', 'Keadaan baru + 了', 'Di akhir kalimat, 了 (le) dapat menandai perubahan keadaan atau informasi baru yang relevan sekarang.',
    ['下雨了。','Xià yǔ le.','Hujan mulai turun.'],
    ['天黑了。','Tiān hēi le.','Hari sudah gelap.']);
  teach('identity', 'A + 是 + B', '是 (shì) menghubungkan subjek dengan nama, profesi atau identitasnya. Gunakan 不是 untuk menyangkal identitas itu.',
    ['他是植物学家。','Tā shì zhíwùxuéjiā.','Dia seorang ahli botani.'],
    ['她是我的粉丝。','Tā shì wǒ de fěnsī.','Dia penggemar saya.']);
  teach('existence', 'Tempat + 有 + benda', 'Mulai dengan lokasi, lalu gunakan 有 (yǒu) untuk memberi tahu apa yang ada di sana.',
    ['地上有水。','Dìshang yǒu shuǐ.','Ada air di lantai.'],
    ['桌子上有一本书。','Zhuōzi shang yǒu yì běn shū.','Ada sebuah buku di atas meja.']);
  teach('transport', '坐 + kendaraan + 去 + tujuan', '坐 (zuò) menyatakan naik kendaraan sebagai penumpang. Setelah jenis kendaraannya, 去 memperkenalkan tujuan perjalanan.',
    ['我们坐高铁去上海。','Wǒmen zuò gāotiě qù Shànghǎi.','Kami naik kereta cepat ke Shanghai.'],
    ['她坐地铁去公司。','Tā zuò dìtiě qù gōngsī.','Dia naik kereta bawah tanah ke kantor.']);
  teach('quality', 'Subjek + 很 + sifat', 'Kata sifat dapat menjadi predikat. 很 (hěn) sering membuat pernyataan netral terasa wajar. Tekanan suara dan konteks menentukan seberapa kuat artinya.',
    ['这个包很重。','Zhège bāo hěn zhòng.','Tas ini berat.'],
    ['环保很重要。','Huánbǎo hěn zhòngyào.','Menjaga lingkungan sangat penting.']);
  teach('habit', 'Subjek + 每天 + kegiatan', '每天 (měitiān) menunjukkan kebiasaan harian. Tempatkan sebelum kegiatan, atau di awal kalimat untuk menekankan rutinitas.',
    ['我每天学习汉语。','Wǒ měitiān xuéxí Hànyǔ.','Saya belajar bahasa Mandarin setiap hari.'],
    ['他每天七点起床。','Tā měitiān qī diǎn qǐchuáng.','Dia bangun pukul tujuh setiap hari.']);
  teach('condition', '如果 A，就 B', '如果 (rúguǒ) menyampaikan syarat. 就 (jiù) menandai akibat atau pilihan yang berlaku ketika syarat itu terpenuhi.',
    ['如果下雨，我就不去了。','Rúguǒ xià yǔ, wǒ jiù bú qù le.','Kalau hujan, saya tidak jadi pergi.'],
    ['如果你有空，就来我家吧。','Rúguǒ nǐ yǒu kòng, jiù lái wǒ jiā ba.','Kalau kamu senggang, mampirlah ke rumah saya.']);
  teach('reason', '因为 A，所以 B', '因为 (yīnwèi) menunjukkan sebab dan 所以 (suǒyǐ) menandai akibat. Dalam percakapan, salah satunya kadang dihilangkan bila hubungannya jelas.',
    ['因为下雨，所以我没去。','Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.','Saya tidak pergi karena hujan.'],
    ['因为路上堵车，所以他迟到了。','Yīnwèi lùshang dǔchē, suǒyǐ tā chídào le.','Dia terlambat karena jalanan macet.']);
  teach('simultaneous', '一边 A，一边 B', 'Pengulangan 一边 (yìbiān) berarti dua kegiatan berlangsung bersamaan. Sebutkan pelaku di awal bila kedua tindakan dilakukan oleh orang yang sama.',
    ['她一边走路，一边唱歌。','Tā yìbiān zǒulù, yìbiān chànggē.','Dia berjalan sambil bernyanyi.'],
    ['我一边做饭，一边听音乐。','Wǒ yìbiān zuòfàn, yìbiān tīng yīnyuè.','Saya memasak sambil mendengarkan musik.']);
  teach('disposal', '把 + objek + tindakan + hasil', '把 (bǎ) menempatkan objek yang sudah diketahui sebelum tindakan. Bagian setelah objek menjelaskan apa yang terjadi padanya.',
    ['请把门关上。','Qǐng bǎ mén guānshang.','Tolong tutup pintunya.'],
    ['先把粉丝泡软。','Xiān bǎ fěnsī pào ruǎn.','Rendam soun sampai lunak terlebih dahulu.']);
  teach('learn', '学 + pelajaran atau keterampilan', '学 (xué) menyatakan proses mempelajari sesuatu. Gunakan 学 untuk kegiatan belajar dan 教 (jiāo) untuk kegiatan mengajar.',
    ['我爱学中文。','Wǒ ài xué Zhōngwén.','Saya suka belajar bahasa Mandarin.'],
    ['她想学游泳。','Tā xiǎng xué yóuyǒng.','Dia ingin belajar berenang.']);
  teach('understand', '了解 + orang atau hal', '了解 dibaca liǎojiě dan berarti mengenal atau memahami. Di sini 了 merupakan bagian dari kata kerja.',
    ['我了解她。','Wǒ liǎojiě tā.','Saya mengenal dia dengan baik.'],
    ['我想了解这个项目。','Wǒ xiǎng liǎojiě zhège xiàngmù.','Saya ingin tahu lebih banyak tentang proyek ini.']);
  teach('order', 'Subjek + tindakan + objek', 'Dalam pernyataan netral, letakkan tindakan sebelum objeknya. Objek dapat muncul lebih awal jika menjadi topik khusus.',
    ['我喝茶。','Wǒ hē chá.','Saya minum teh.'],
    ['我吃米饭。','Wǒ chī mǐfàn.','Saya makan nasi.']);
  teach('meet', '见面 atau 见 + orang', '见面 (jiànmiàn) sudah memuat objek 面. Letakkan lawan bertemu sesudah 跟 sebelum 见面, atau gunakan 见 langsung diikuti nama orang.',
    ['我明天跟他见面。','Wǒ míngtiān gēn tā jiànmiàn.','Besok saya akan bertemu dengannya.'],
    ['我想见你。','Wǒ xiǎng jiàn nǐ.','Saya ingin bertemu denganmu.']);
  teach('know', '认识 + orang', '认识 (rènshi) menyatakan kenal seseorang. 知道 (zhīdào) biasanya dipakai untuk mengetahui fakta atau informasi.',
    ['很高兴认识你。','Hěn gāoxìng rènshi nǐ.','Senang berkenalan denganmu.'],
    ['你认识他吗？','Nǐ rènshi tā ma?','Kamu kenal dia?']);
  teach('like', '喜欢 + benda atau kegiatan', '喜欢 (xǐhuan) menyatakan kesukaan. Sesudahnya bisa berupa benda atau kegiatan yang disukai.',
    ['我喜欢这本书。','Wǒ xǐhuan zhè běn shū.','Saya suka buku ini.'],
    ['她喜欢听音乐。','Tā xǐhuan tīng yīnyuè.','Dia suka mendengarkan musik.']);
  teach('again', '再见', '再见 (zàijiàn) merupakan salam perpisahan. 再 berarti “lagi” dan 见 berarti “bertemu”.',
    ['明天再见！','Míngtiān zàijiàn!','Sampai besok!'],
    ['老师，再见！','Lǎoshī, zàijiàn!','Sampai jumpa, Bu Guru!']);

  // Each matcher consumes a prefix (group 1) and only the span to change
  // (group 2). Restrict the surrounding context to limit false corrections.
  function inspect(sentence,start,grammar,corrections,side) {
    const end=start+Array.from(sentence).length;
    const annotations=new Map();
    const firstCorrection=corrections.length;
    function annotate(name) {
      if(!annotations.has(name)){
        const id=name+'-'+start;
        annotations.set(name,id);
        grammar.push({id,side,start,end,...patterns.get(name)});
      }
      return annotations.get(name);
    }
    function edit(name,match,replace,type,reason,severity='error') {
      for(const m of sentence.matchAll(match)){
        const original=m[2];
        const before=m.index+m[1].length;
        const i=start+Array.from(sentence.slice(0,before)).length;
        const j=i+Array.from(original).length;
        const replacement=typeof replace==='function'?replace(m):replace;
        if(replacement===original)continue;
        // Ignore lower-priority rewrites that overlap the current correction.
        let overlap=false;
        for(let k=firstCorrection;k<corrections.length;k++){
          const c=corrections[k];
          if(c.start<j&&i<c.end){overlap=true;break;}
        }
        if(overlap)continue;
        const grammarId=annotate(name);
        corrections.push({side,start:i,end:j,original,replacement,severity,type,reason,grammarId});
      }
    }
    // 让后面的人先走 is grammatical. Limit corrections to a second action.
    edit('sequence', /([\p{Script=Han}，,、])([让讓]后|[让讓]後|燃后|然候)(?=洗澡|[吃做煮]饭|吃飯|去|再|回家|出[门門]|上[学學班床车車]|睡[觉覺]|看[书書]|休息|工作|[喝洗]水|[学學][习習]|出[发發]|打[电電][话話]|我[们們]?就)/gu,
      m=>m[2].includes('後')?'然後':'然后','spelling','Kata penghubung yang berarti “lalu” ditulis 然后 (ránhòu). 让 berarti mengizinkan atau menyuruh.');
    // A comma is optional. Offer it separately only in a diagnosed sequence.
    for(const c of corrections.slice(firstCorrection)){
      if(c.start<start||c.grammarId!==annotations.get('sequence')||c.type!=='spelling')continue;
      if(!/\p{Script=Han}/u.test(Array.from(sentence)[c.start-start-1]))continue;
      corrections.push({side,start:c.start,end:c.start,original:'',replacement:'，',severity:'suggestion',type:'punctuation',
        reason:'Koma memberi jeda agar kedua kegiatan lebih mudah dibaca.',grammarId:c.grammarId});
    }
    edit('have', /([我你他她您][们們]?|大家|这里|這裡|那里|那裡)(不有)(?=[钱錢空车車书書]|[时時][间間]|朋友|工作|[办辦]法|[问問][题題]|[机機][会會]|[经經][验驗])/gu,
      ()=>/[們這裡錢車書時間辦問題機經驗]/u.test(sentence)?'沒有':'没有','grammar','Untuk menyatakan tidak punya, gunakan 没有 (méiyǒu).');
    edit('past', /([我你他她][们們]?(?:昨天|前天|昨晚|今天|早上)?[没沒]有?(?:去|吃|喝|看|坐|[买買]))(了)(?=学校|學校|公司|北京|[饭飯茶水书書]|咖啡|[电電]影|公交[车車])/gu,
      '','grammar','没（有）menandai tindakan yang tidak terjadi. Hilangkan 了 setelah kata kerja ini.');
    edit('comparison', /(比(?:[我你她他][们們]?|昨天|去年|以前|弟弟|哥哥|姐姐|妹妹|[这這那][个個]))(很)(?=高|矮|快|慢|大|小|重|[轻輕贵貴热熱远遠]|冷|好|漂亮|便宜)/gu,
      '','grammar','Dalam perbandingan sederhana dengan 比, letakkan sifat tepat setelah pembanding. Hilangkan 很.');
    edit('time', /(^[\s“「]*(?:[我你他她][们們]?|大家))((去学校|去學校|去公司|去北京|去上海|去上班|去[银銀]行|回家|上[学學]|[学學][习習]中文|[学學][习習][汉漢][语語])(明天|今天|昨天|后天|後天|每天))(?=\s*[。！？.!?]?\s*$)/gu,
      m=>m[4]+m[3],'word_order','Pindahkan waktunya ke depan kegiatan agar urutan kalimat netral lebih alami.','suggestion');
    edit('location', /(^[\s“「]*[我你他她][们們]?(?:明天|今天|每天|昨天)?)(([学學][习習]中文|[学學][习習][汉漢][语語]|看[书書]|吃[饭飯]|喝咖啡|[写寫]作[业業]|工作)(在(?:家里|家裡|家|学校|學校|[图圖][书書][馆館]|餐[厅廳]|公司|[银銀]行)))(?=[。！？.!?]?\s*$)/gu,
      m=>m[4]+m[3],'word_order','Dalam kalimat netral, sebutkan tempat dengan 在 sebelum menyebutkan kegiatannya.','suggestion');
    edit('quantity', /(^|[有了买買借看给給送拿])(二[个個])(?=[书書](?:$|[。！？，、,.!?\s]))/gu,
      m=>m[2]==='二個'?'兩本':'两本','word_choice','Untuk dua buku, gunakan 两本书 (liǎng běn shū). 两 digunakan sebelum penggolong 本.');
    edit('quantity', /([一两兩三四五六七八九十这這那])([个個])(?=[书書](?:$|[。！？，、,.!?\s]|[和与與真很在是]))/gu,
      '本','word_choice','Untuk menghitung buku, gunakan 本 (běn).');
    edit('quantity', /([一两兩三四五六七八九])([个個])(?=(?:[车車]|[机機]|[门門]|[电電]影)票[。，、！？,.!?\s]|(?:[车車]|[机機]|[门門]|[电電]影)票$)/gu,
      m=>m[2]==='個'?'張':'张','word_choice','Penggolong yang lazim untuk tiket adalah 张 (zhāng).','suggestion');
    edit('manner', /([认認]真|[专專]心|慢慢|高[兴興]|[轻輕][轻輕]|[开開]心|仔[细細])([的得])(?=[听聽](?:[课課了着著说說]|[。，！？,.!?\s]|$)|笑了|走了|[学學][习習]中文|看[书書]|[说說]道|[关關]上|[检檢]查了)/gu,
      '地','grammar','Kata ini menerangkan cara melakukan tindakan. Gunakan 地 (de) dalam tulisan baku.','suggestion');
    edit('degree', /([我你他她您][们們]?(?:跑|走|写|寫|[说說]|唱|跳|[学學]|[听聽]|做|吃|睡)|[汉漢][语語][说說]|中文[说說])([地的])(?=(?:很|太|真|非常|特别|特別|比我)(?:快|慢|清楚|好|漂亮|流利|高|[认認]真|[标標]准|[开開]心|香|早|晚|[远遠]))/gu,
      '得','grammar','Sesudah kata kerja, gunakan 得 (de) untuk memperkenalkan pelengkap cara atau hasil.');
    edit('modifier', /((?:[这這那]是|[我你他她][们們]?的朋友是)[我你他她您][们們]?)(地|得)(?=[书書猫貓狗车車]|爸爸|[妈媽][妈媽]|朋友|[老教][师師]|同事|同[学學]|[电電][话話]|[手机機]|名字)/gu,
      '的','grammar','Untuk menghubungkan pemilik dan benda miliknya, gunakan 的 (de).');
    edit('progressive', /(正)(再)(?=吃[饭飯]|工作|看[书書]|[学學][习習]|[开開][会會]|[写寫]作[业業])/gu,
      '在','spelling','Untuk kegiatan yang sedang berlangsung, tulis 正在 (zhèngzài).');
    edit('repeat', /([请請]|[请請]你|麻[烦煩]你)(在)(?=(?:[说說读讀写寫听聽]|念|看|做)一遍)/gu,
      '再','word_choice','Untuk meminta pengulangan, gunakan 再 (zài) yang berarti “lagi”.');
    edit('question', /(^[\s“「]*[你您他她][们們]?(?:明天|今天|昨天|[现現]在)?(?:去不去|[来來]不[来來]|要不要|是不是|能不能|可不可以|有[没沒]有|喜不喜[欢歡])(?:去[学學]校|[学學]生|中文|[时時][间間]|[这這]本[书書])?)([吗嗎])(?=[？?]?\s*$)/gu,
      '','grammar','Bentuk tanya A 不 A sudah menyatakan pilihan. Hilangkan 吗 di akhir pertanyaan langsung ini.');
    edit('question', /([你您他她][们們]?(?:是[学學]生|去[学學]校|有空|[会會][说說]中文|[还還]好|吃[饭飯]了))([妈媽马馬])(?=[？?])/gu,
      m=>/[媽馬]/u.test(m[2])?'嗎':'吗','spelling','Partikel tanya ditulis 吗 (ma). 妈 berarti ibu dan 马 berarti kuda.');
    edit('transport', /([我你他她您][们們]?(?:想|要|每天|昨天|明天|今天|可以)?)(做)(?=(?:高[铁鐵]|地[铁鐵]|[飞飛][机機]|公交[车車]|火[车車])(?:去|[来來]|到|回|上班|上[学學]))/gu,
      '坐','word_choice','Untuk naik kendaraan sebagai penumpang, gunakan 坐 (zuò). 做 berarti melakukan atau membuat.');
    edit('meet', /([我你他她][们們]?(?:想|要|想要|打算|希望))(见面|見面)(?=[我你他她您](?:[们們]?)[。！？,.!?\s]|[我你他她您][们們]?$)/gu,
      m=>m[2][0],'grammar','Jika orangnya langsung mengikuti kata kerja, gunakan 见. Bentuk lain adalah 跟 + orang + 见面.');
    edit('know', /([很真]高[兴興])((?:[认認])[时時是事])(?=[你您大家])/gu,
      m=>m[2].startsWith('認')?'認識':'认识','spelling','Kata yang berarti berkenalan ditulis 认识 (rènshi).');
    edit('like', /([我你他她您][们們]?(?:很|最|也|真)?)(喜[换換]|洗[欢歡])(?=吃|喝|[学學]|看|[听聽]|中文|[汉漢][语語]|唱歌|跳舞)/gu,
      m=>/[換歡]/u.test(m[2])?'喜歡':'喜欢','spelling','Kata yang berarti menyukai ditulis 喜欢 (xǐhuan).');
    edit('again', /(^\s*|明天|[老教][师師]，)(在)(?=[见見][！!。.]\s*$)/gu,
      '再','spelling','Salam perpisahan ditulis 再见 (zàijiàn). 再 berarti lagi.');

    const clues = [
      ['sequence', /然[后後]/u],
      ['comparison', /比(?:[我你她他]|昨天|去年|以前|[这這那][个個])[\p{Script=Han}]{0,3}(?:高|快|慢|小|大|重|[轻輕贵貴热熱远遠]|冷|好|漂亮|便宜)/u],
      ['condition', /如果.{1,25}就/u],
      ['reason', /因[为為].{1,25}所以/u],
      ['simultaneous', /一[边邊].{1,25}一[边邊]/u],
      ['disposal', /把(?:[门門]|粉[丝絲]|[这那這](?:件|个|個|本)|[书書]|[灯燈]|它).{1,20}(?:上|好|[开開关關]|[给給]|完|[软軟]|[进進]|到)/u],
      ['transport', /坐(?:高[铁鐵]|地[铁鐵]|[飞飛][机機]|公交[车車]|火[车車])去/u],
      ['modal', /[我你他她您][们們]?得(?:去|走|[来來]|回家|上班|早|先|赶|趕)/u],
      ['degree', /[跑走写寫做说說学學唱睡吃跳]得(?:很|太|真|非常|特别|特別|比|好|快|慢)/u],
      ['result', /得了(?:第|[满滿]分|[奖獎])/u],
      ['understand', /了解(?:[我你她他您]|[这這那]|情况|情況|更多)/u],
      ['manner', /(?:[认認]真|[专專]心|慢慢|高[兴興]|仔[细細]|[开開]心)地/u],
      ['existence', /(?:[地桌床墙牆]上|[家房屋店][里裡]|[这這那][里裡]|[前后後外里裡]面)有/u],
      ['location', /在.{1,10}(?:工作|吃[饭飯]|看[书書]|[学學][习習]|休息)/u],
      ['progressive', /正在|[我你他她][们們]?在(?:吃[饭飯]|看[书書]|[学學][习習]|工作|[开開][会會])/u],
      ['repeat', /再.{1,4}一遍/u],
      ['habit', /每天.{1,16}(?:[学學][习習]|工作|坐|起床|上班|早起|跑步)/u],
      ['past', /[没沒]有?(?:去|[来來]|吃|喝|[买買]|[听聽]|做|看)/u],
      ['have', /[我你他她][们們]?[没沒]有(?:[钱錢车車]|[时時][间間]|朋友|工作|[机機][会會])/u],
      ['question', /[吗嗎][？?]?\s*$/u],
      ['change', /(?:下雨|天黑|[变變]冷|九[点點]|[迟遲]到)了[。！？.!?]?\s*$/u],
      ['completed', /[买買看喝吃听聽上做发發写寫去]了(?=[\p{Script=Han}])/u],
      ['quantity', /[一两兩三四五六七八九十](?:本[书書]|[张張].{0,2}票|[个個]苹果)/u],
      ['quality', /很(?:好吃|重要|漂亮|高|矮|重|[轻輕贵貴热熱远遠]|冷|好|快|慢)[。！？.!?]?\s*$/u],
      ['modifier', /[我你他她您][们們]?的(?:[书書猫貓狗车車]|朋友|名字|粉[丝絲])/u],
      ['identity', /[我你他她][们們]?是(?:[我你他她]的)?(?:植物[学學]家|[学學]生|粉[丝絲]|老[师師]|[医醫]生|工程[师師])/u],
      ['learn', /[学學](?:中文|[汉漢][语語]|游泳)/u],
      ['order', /(?:[我你他她][们們]?)(?:吃(?:苹果|米饭|米飯)|喝(?:茶|水|咖啡)|看[书書]|听音乐|聽音樂)/u],
      ['like', /喜[欢歡](?:吃|喝|[学學]|[听聽]|看|中文|[这這那]|[唱跳])/u],
      ['meet', /[跟和].{1,5}[见見]面/u],
      ['know', /[认認][识識][我你他她您]/u],
      ['again', /再[见見][。！!.]?\s*$/u],
      ['time', /(?:昨天|明天|今天|前天|[后後]天|昨晚)(?:[我你他她][们們]?)?(?:去|上班|在|回家|[来來]|坐|[学學])/u]
    ];
    for(const [name,regex] of clues)if(annotations.size<3&&regex.test(sentence))annotate(name);
  }

  function check(text,side='source') {
    if(typeof text!=='string'||/[\ud800-\udfff]/u.test(text)||!['source','target'].includes(side))throw new TypeError('Teks atau sisi pemeriksaan tidak valid.');
    const grammar=[],corrections=[];
    let start=0;
    for(const match of text.matchAll(/[^。！？.!?\r\n；;]+[。！？.!?]*|[。！？.!?\r\n；;]+/gu)){
      const sentence=match[0];
      if(/\p{Script=Han}/u.test(sentence))inspect(sentence,start,grammar,corrections,side);
      start+=Array.from(sentence).length;
    }
    corrections.sort((a,b)=>a.start-b.start||a.end-b.end);
    return {grammar,corrections,preview:apply(text,corrections)};
  }

  function apply(text,corrections) {
    const chars=Array.from(text),out=[];
    let cursor=0,insertion=-1;
    for(const {start,end,original,replacement} of [...corrections].sort((a,b)=>a.start-b.start||a.end-b.end)){
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<cursor||end<start||end>chars.length||
         (start===end&&insertion===start)||chars.slice(start,end).join('')!==original||typeof replacement!=='string'){
        throw new RangeError('Rentang koreksi tidak cocok dengan teks asli.');
      }
      out.push(chars.slice(cursor,start).join(''),replacement);
      if(start===end)insertion=start;
      cursor=end;
    }
    return out.join('')+chars.slice(cursor).join('');
  }

  // The local model proposes an edit only. Never display a generated grammatical
  // explanation. Accept a single, verified substitution in a supported context.
  teach('wear','戴 + aksesori atau 穿 + pakaian','戴 (dài) digunakan untuk aksesori seperti topi dan kacamata. 穿 (chuān) digunakan untuk pakaian dan sepatu.',
    ['我戴帽子。','Wǒ dài màozi.','Saya memakai topi.'],
    ['他穿了一件白衬衫。','Tā chuān le yí jiàn bái chènshān.','Dia mengenakan kemeja putih.']);
  teach('vehicle','坐 atau 乘 + kendaraan','坐 (zuò) dan 乘 (chéng) menyatakan naik kendaraan. 做 (zuò) berarti melakukan atau membuat.',
    ['他每天乘公共汽车上班。','Tā měitiān chéng gōnggòng qìchē shàngbān.','Setiap hari dia naik bus ke tempat kerja.'],
    ['我坐公交车回家。','Wǒ zuò gōngjiāochē huí jiā.','Saya naik bus pulang.']);
  teach('medicine','吃药 atau 服药','Gunakan 吃药 (chī yào) untuk minum obat dalam percakapan. 服药 (fú yào) lebih formal. Untuk obat cair, 喝 juga dapat digunakan.',
    ['我吃药了。','Wǒ chī yào le.','Saya sudah minum obat.'],
    ['他正在服药。','Tā zhèngzài fú yào.','Dia sedang menjalani pengobatan.']);
  teach('play','打 + olahraga atau 弹 + alat musik petik dan tuts','Gunakan 打 (dǎ) untuk bermain basket atau tenis. Untuk piano dan gitar, gunakan 弹 (tán).',
    ['她会弹钢琴。','Tā huì tán gāngqín.','Dia bisa bermain piano.'],
    ['他们在打篮球。','Tāmen zài dǎ lánqiú.','Mereka sedang bermain basket.']);
  const approved=[
    ['wear','穿','戴',/^(?:上|着|著|了)?(?:帽子|眼[镜鏡]|口罩|手表|耳[环環]|手套)/u],
    ['wear','戴','穿',/^(?:上|着|著|了)?(?:衣服|裤子|褲子|外套|鞋|裙子)/u],
    ['vehicle','做','坐',/^(?:公共汽[车車]|公交[车車]|火[车車]|地[铁鐵]|高[铁鐵]|[飞飛][机機]|出租[车車])/u],
    ['vehicle','做','乘',/^(?:公共汽[车車]|公交[车車]|火[车車]|地[铁鐵]|高[铁鐵]|[飞飛][机機]|出租[车車])/u],
    ['medicine','喝','吃',/^(?:了)?[药藥]片/u],
    ['play','打','弹',/^(?:钢琴|吉他)/u],['play','打','彈',/^(?:鋼琴|吉他)/u],
    ['play','玩','打',/^(?:[篮籃]球|网球|網球|乒乓球)/u],
    ['sequence','让后','然后',/^(?:洗澡|吃饭|去|离开|回家|出门|上班|休息|学习|出发)/u],
    ['progressive','正再','正在',/^(?:吃|看|写|学|说|工作|想|走|开|读|讨论|做)/u],
    ['have','不有','没有',/^(?:空|时间|钱|车|书|朋友|机会|经验)/u]
  ];
  function confirmSuggestion(text,proposal,side='source'){
    if(!proposal||typeof text!=='string'||!['source','target'].includes(side)||Array.from(text).length>160)return null;
    const {original,replacement}=proposal;
    if(typeof original!=='string'||typeof replacement!=='string'||!original||text.split(original).length!==2)return null;
    const revised=text.replace(original,()=>replacement);
    if(revised===text||check(revised,side).corrections.length)return null;
    for(const [name,from,to,tail] of approved){
      for(const m of text.matchAll(new RegExp(from,'gu'))){
        if(!tail.test(text.slice(m.index+from.length))||text.slice(0,m.index)+to+text.slice(m.index+from.length)!==revised)continue;
        const start=Array.from(text.slice(0,m.index)).length, end=start+Array.from(from).length;
        const pattern=patterns.get(name),id='model-'+name+'-'+start;
        return {correction:{side,start,end,original:from,replacement:to,severity:'suggestion',type:'word_choice',reason:pattern.explanation,grammarId:id,ai:true},
          rule:{...pattern,side,start:0,end:Array.from(text).length,id,ai:true}};
      }
    }
    return null;
  }

  // Original, sentence-aligned translations for offline reading. No input
  // from users is ever appended to this corpus.
  pairs.push(
    ['我喝水。','Saya minum air.'],
    ['我吃饭。','Saya makan.'],
    ['她戴眼镜。','Dia memakai kacamata.'],
    ['他穿鞋。','Dia memakai sepatu.'],
    ['请你把窗户关上。','Tolong tutup jendelanya.'],
    ['他昨天来我家了。','Kemarin dia datang ke rumah saya.'],
    ['我每天坐公共汽车上班。','Setiap hari saya naik bus ke tempat kerja.'],
    ['交管部门发布了通知。','Pihak pengelola lalu lintas mengeluarkan pemberitahuan.'],
    ['这碗粉丝很好吃。','Soun dalam mangkuk ini enak sekali.'],
    ['这样做行吗？','Bolehkah saya melakukannya seperti ini?'],
    ['请重新说一遍。','Tolong katakan sekali lagi.'],
    ['他做事总是半途而废。','Dia selalu berhenti di tengah jalan saat mengerjakan sesuatu.'],
    ['我愛學中文。','Saya suka belajar bahasa Mandarin.'],
    ['货，货！','Barang, barang!'],
    ['🌏我爱你。','🌏Aku mencintaimu.'],
    ['你呢？','Kalau kamu?'],
    ['我是他的铁杆粉丝。','Saya penggemar beratnya.'],
    ['高铁站在哪里？','Di mana stasiun kereta cepat?'],
    ['她是植物学家。','Dia seorang ahli botani.'],
    ['我昨天去学校了。','Kemarin saya pergi ke sekolah.'],
    ['我先喝水，然后出门。','Saya minum air dulu, lalu berangkat.'],
    ['我吃饭然后洗澡。','Saya makan lalu mandi.'],
    ['我先吃饭，然后洗澡。','Saya makan dulu, lalu mandi.'],
    ['我吃完饭，然后洗澡。','Setelah selesai makan, saya mandi.'],
    ['我先吃饭，然后去学校。','Saya makan dulu, lalu berangkat ke sekolah.'],
    ['我先吃饭，然后去上班。','Saya makan dulu, lalu berangkat kerja.'],
    ['我先洗澡，然后睡觉。','Saya mandi dulu, lalu tidur.'],
    ['我们先吃饭，然后去看电影。','Kami makan dulu, lalu pergi menonton film.'],
    ['我去学校。','Saya pergi ke sekolah.'],
    ['我今天去学校。','Hari ini saya pergi ke sekolah.'],
    ['我今天去公司。','Hari ini saya pergi ke kantor.'],
    ['我明天去公司。','Besok saya pergi ke kantor.'],
    ['我明天去北京。','Besok saya pergi ke Beijing.'],
    ['我有两本书。','Saya punya dua buku.'],
    ['我昨天没去公司。','Kemarin saya tidak pergi ke kantor.'],
    ['我昨天没吃饭。','Kemarin saya tidak makan.'],
    ['我没吃饭。','Saya belum makan.'],
    ['我没有时间。','Saya tidak punya waktu.'],
    ['我在家吃饭。','Saya makan di rumah.'],
    ['我在家学习中文。','Saya belajar bahasa Mandarin di rumah.'],
    ['我在公司工作。','Saya bekerja di kantor.'],
    ['我在学校学习中文。','Saya belajar bahasa Mandarin di sekolah.'],
    ['我在图书馆看书。','Saya membaca buku di perpustakaan.'],
    ['他比我高。','Dia lebih tinggi dari saya.'],
    ['他比我大。','Dia lebih tua dari saya.'],
    ['他跑得快。','Dia berlari cepat.'],
    ['她笑得很开心。','Dia tertawa gembira.'],
    ['他说得很好。','Cara bicaranya bagus.'],
    ['我想见他。','Saya ingin bertemu dengannya.'],
    ['他正在看书。','Dia sedang membaca buku.'],
    ['我正在学习中文。','Saya sedang belajar bahasa Mandarin.'],
    ['你明天去不去？','Apakah kamu jadi pergi besok?'],
    ['你去不去？','Kamu pergi atau tidak?'],
    ['你是不是学生？','Kamu pelajar atau bukan?'],
    ['你会说中文吗？','Apakah kamu bisa berbahasa Mandarin?'],
    ['你有空吗？','Kamu ada waktu?'],
    ['我买了一张票。','Saya membeli satu tiket.'],
    ['我有一本书。','Saya punya sebuah buku.'],
    ['我坐高铁去上海。','Saya naik kereta cepat ke Shanghai.'],
    ['我是她的粉丝。','Saya penggemarnya.'],
    ['这位歌手有很多粉丝。','Penyanyi ini punya banyak penggemar.'],
    ['我喜欢吃粉丝。','Saya suka makan soun.'],
    ['把粉丝泡软。','Rendam soun sampai lunak.'],
    ['她把粉丝放进汤里。','Dia memasukkan soun ke dalam sup.'],
    ['他是我的粉丝。','Dia penggemar saya.'],
    ['粉丝们在门口等她。','Para penggemar menunggunya di depan pintu.'],
    ['她的粉丝很多。','Penggemarnya banyak.'],
    ['他是一位植物学家。','Dia seorang ahli botani.'],
    ['这位植物学家正在研究一种新植物。','Ahli botani ini sedang meneliti jenis tumbuhan baru.'],
    ['他研究植物学。','Dia mendalami ilmu botani.'],
    ['保护环境很重要。','Melindungi lingkungan sangat penting.'],
    ['我们应该保护环境。','Kita sebaiknya menjaga lingkungan.'],
    ['我关心环保。','Saya peduli terhadap kelestarian lingkungan.'],
    ['环保是环境保护的简称。','环保 adalah singkatan dari 环境保护 yang berarti perlindungan lingkungan.'],
    ['明天我们坐高铁去北京。','Besok kami naik kereta cepat ke Beijing.'],
    ['高铁很快。','Kereta cepat melaju kencang.'],
    ['请问，高铁站怎么走？','Permisi, bagaimana cara menuju stasiun kereta cepat?'],
    ['交管部门提醒大家注意安全。','Petugas lalu lintas mengingatkan semua orang agar berhati-hati.'],
    ['这家银行几点开门？','Bank ini buka pukul berapa?'],
    ['他在银行工作。','Dia bekerja di bank.'],
    ['明天去行吗？','Bolehkah kita pergi besok?'],
    ['请读第一行。','Tolong baca baris pertama.'],
    ['请重新检查。','Tolong periksa kembali.'],
    ['这个箱子很重。','Kotak ini berat.'],
    ['我得去上班了。','Saya harus berangkat kerja sekarang.'],
    ['我得去学校了。','Saya harus berangkat ke sekolah sekarang.'],
    ['她得了第一名。','Dia meraih juara pertama.'],
    ['请认真地听。','Tolong simak baik-baik.'],
    ['我了解他。','Saya mengenalnya dengan baik.'],
    ['你了解她吗？','Apakah kamu mengenalnya dengan baik?'],
    ['东西在哪儿？','Di mana barangnya?'],
    ['桌子上有很多东西。','Ada banyak barang di atas meja.'],
    ['这条路是东西走向。','Jalan ini membentang dari timur ke barat.'],
    ['结果出来了。','Hasilnya sudah keluar.'],
    ['这棵树开始结果了。','Pohon ini mulai berbuah.'],
    ['这样做可以一举两得。','Dengan cara ini kita bisa mencapai dua tujuan sekaligus.'],
    ['别半途而废。','Jangan menyerah di tengah jalan.'],
    ['大家异口同声地说好。','Semua serentak menjawab setuju.'],
    ['你好！','Halo!'],
    ['你好。','Halo.'],
    ['你好吗？','Apa kabar?'],
    ['我很好，谢谢。','Saya baik-baik saja, terima kasih.'],
    ['谢谢你。','Terima kasih.'],
    ['不用谢。','Sama-sama.'],
    ['很高兴见到你。','Senang bertemu denganmu.'],
    ['你叫什么名字？','Siapa namamu?'],
    ['我叫小明。','Nama saya Xiaoming.'],
    ['我爱你。','Aku mencintaimu.'],
    ['我来自印度尼西亚。','Saya berasal dari Indonesia.'],
    ['我是印度尼西亚人。','Saya orang Indonesia.'],
    ['我不会说中文。','Saya tidak bisa berbahasa Mandarin.'],
    ['我想学中文。','Saya ingin belajar bahasa Mandarin.'],
    ['我正在学习汉语。','Saya sedang belajar bahasa Mandarin.'],
    ['我喜欢喝茶。','Saya suka minum teh.'],
    ['我喜欢学习中文。','Saya suka belajar bahasa Mandarin.'],
    ['我很喜欢学习中文。','Saya sangat suka belajar bahasa Mandarin.'],
    ['我每天学习中文。','Setiap hari saya belajar bahasa Mandarin.'],
    ['我喜欢吃苹果。','Saya suka makan apel.'],
    ['我想喝水。','Saya ingin minum air.'],
    ['这个多少钱？','Berapa harganya?'],
    ['我听不懂。','Saya tidak mengerti apa yang saya dengar.'],
    ['请说慢一点。','Tolong bicara sedikit lebih pelan.'],
    ['你能帮我吗？','Bisakah kamu membantu saya?'],
    ['你在做什么？','Kamu sedang apa?'],
    ['你吃饭了吗？','Kamu sudah makan?'],
    ['我吃过了。','Saya sudah makan.'],
    ['你去哪儿？','Kamu mau ke mana?'],
    ['今天的天气很好。','Cuaca hari ini cerah.'],
    ['今天天气很好。','Cuaca hari ini bagus.'],
    ['明天见！','Sampai jumpa besok!'],
    ['再见！','Sampai jumpa!'],
    ['早上好！','Selamat pagi!'],
    ['下午好！','Selamat siang!'],
    ['晚上好！','Selamat malam!'],
    ['现在几点了？','Sekarang pukul berapa?'],
    ['会议几点开始？','Rapatnya mulai pukul berapa?'],
    ['会议九点开始。','Rapat dimulai pukul sembilan.'],
    ['请把文件发给我。','Tolong kirimkan dokumen itu kepada saya.'],
    ['我已经收到邮件了。','Saya sudah menerima surelnya.'],
    ['今天我们要开会。','Hari ini kita akan mengadakan rapat.'],
    ['请检查设备。','Tolong periksa peralatannya.'],
    ['货物已经到了。','Barangnya sudah tiba.'],
    ['我们什么时候发货？','Kapan kita mengirim barang?'],
    ['请确认数量。','Tolong pastikan jumlahnya.'],
    ['我在工厂工作。','Saya bekerja di pabrik.'],
    ['今天我上夜班。','Hari ini saya masuk sif malam.'],
    ['我们一起去吧！','Ayo kita pergi bersama!'],
    ['今天是星期一。','Hari ini hari Senin.'],
    ['小明早上六点起床。','Xiaoming bangun pukul enam pagi.'],
    ['他先洗脸，然后吃早饭。','Dia mencuci muka dulu, lalu sarapan.'],
    ['七点，他坐公交车去上班。','Pukul tujuh, dia naik bus ke tempat kerja.'],
    ['到了公司，他先看邮件。','Setibanya di kantor, dia membaca surel terlebih dahulu.'],
    ['上午九点，他和同事们开会。','Pukul sembilan pagi, dia rapat dengan rekan-rekannya.'],
    ['中午，他们一起去食堂吃饭。','Siang harinya, mereka makan bersama di kantin.'],
    ['下午，他把报告发给了经理。','Sore harinya, dia mengirimkan laporan kepada manajernya.'],
    ['下班后，他去超市买菜。','Sepulang kerja, dia berbelanja bahan makanan di pasar swalayan.'],
    ['晚上，他和家人一起吃晚饭。','Malamnya, dia makan malam bersama keluarga.'],
    ['周末，我们去了植物园。','Akhir pekan lalu, kami pergi ke kebun raya.'],
    ['在那里，我们遇到了一位植物学家。','Di sana, kami bertemu dengan seorang ahli botani.'],
    ['她给我们介绍了几种植物。','Dia memperkenalkan beberapa jenis tumbuhan kepada kami.'],
    ['我们还一起讨论了环保问题。','Kami juga membahas masalah lingkungan bersama-sama.'],
    ['回家的路上，我们坐上了高铁。','Dalam perjalanan pulang, kami naik kereta cepat.']
  );
  const api={check,apply,pairs,confirmSuggestion};
  root.TranslatorGrammar=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
