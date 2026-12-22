#!/usr/bin/env python3
from __future__ import annotations
import csv, json, re, hashlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'audit/hsk1_hsk6_vocabulary.before_v8.json'
OUT=ROOT/'data/hsk1_hsk6_vocabulary.json'
WRAP=ROOT/'data/vocabulary-data.js'
CSV=ROOT/'data/kosakata_hsk1_6.csv'
REPORT=ROOT/'data/vocabulary-audit-report.csv'

# Curated high-confidence Indonesian meanings for the entire HSK1 learning set.
HSK1 = {
'爱':'cinta; mencintai','八':'delapan','爸爸':'ayah; papa','杯子':'cangkir; gelas','北京':'Beijing','本':'kata bantu bilangan untuk buku dan benda berjilid','不客气':'sama-sama; jangan sungkan','不':'tidak; bukan','菜':'masakan; sayur','茶':'teh','吃':'makan','出租车':'taksi','打电话':'menelepon','大':'besar','的':'partikel atribut atau kepemilikan','点':'titik; sedikit; pukul (jam)','电脑':'komputer','电视':'televisi','电影':'film','东西':'barang; sesuatu','都':'semua; keduanya','读':'membaca; belajar','对不起':'maaf','多':'banyak','多少':'berapa banyak; berapa','儿子':'anak laki-laki','二':'dua','饭店':'restoran; hotel','飞机':'pesawat','分钟':'menit','高兴':'senang','个':'kata bantu bilangan umum','工作':'bekerja; pekerjaan','狗':'anjing','汉语':'bahasa Mandarin; bahasa Tionghoa','好':'baik; bagus','号':'nomor; tanggal','喝':'minum','和':'dan; dengan','很':'sangat','后面':'belakang; di belakang','回':'kembali; membalas','会':'bisa karena telah mempelajari; tahu cara','几':'berapa; beberapa','家':'rumah; keluarga','叫':'bernama; memanggil','今天':'hari ini','九':'sembilan','开':'membuka; menjalankan; mengemudikan','看':'melihat; menonton; membaca','看见':'melihat; terlihat','块':'potong; buah; kuai (satuan uang informal)','来':'datang','老师':'guru','了':'partikel aspek selesai atau perubahan keadaan','冷':'dingin','里':'di dalam','六':'enam','妈妈':'ibu; mama','吗':'partikel tanya ya/tidak','买':'membeli','猫':'kucing','没关系':'tidak apa-apa','没有':'tidak punya; tidak ada; belum','米饭':'nasi matang','明天':'besok','名字':'nama','哪':'yang mana','哪儿':'di mana','那':'itu','呢':'partikel tanya/topik; bagaimana dengan…','能':'mampu; bisa','你':'kamu; Anda','年':'tahun','女儿':'anak perempuan','朋友':'teman','漂亮':'cantik; indah','苹果':'apel','七':'tujuh','钱':'uang','前面':'depan; di depan','请':'silakan; meminta; mengundang','去':'pergi','热':'panas','人':'orang','认识':'mengenal; mengetahui seseorang','三':'tiga','商店':'toko','上':'atas; naik; mengikuti','上午':'pagi; sebelum tengah hari','少':'sedikit; kurang','谁':'siapa','什么':'apa','十':'sepuluh','时候':'waktu; saat','是':'adalah; merupakan','书':'buku','水':'air','水果':'buah-buahan','睡觉':'tidur','说':'berbicara; mengatakan','四':'empat','岁':'tahun usia','他':'dia (laki-laki)','她':'dia (perempuan)','太':'terlalu; sangat (sering dengan 了)','天气':'cuaca','听':'mendengar; mendengarkan','同学':'teman sekelas','喂':'halo (telepon)','我':'saya; aku','我们':'kami; kita','五':'lima','喜欢':'suka; menyukai','下':'bawah; turun','下午':'sore','下雨':'turun hujan','先生':'Tuan; Bapak','现在':'sekarang','想':'ingin; berpikir; merindukan','小':'kecil; muda','小姐':'nona; wanita muda (perhatikan konteks penggunaan)','些':'beberapa','写':'menulis','谢谢':'terima kasih','星期':'pekan; minggu','学生':'murid; siswa','学习':'belajar; mempelajari','学校':'sekolah','一':'satu','衣服':'pakaian','医生':'dokter','医院':'rumah sakit','椅子':'kursi','一点儿':'sedikit','有':'memiliki; ada','月':'bulan','在':'berada di; di; sedang','再见':'sampai jumpa','怎么':'bagaimana','怎么样':'bagaimana; bagaimana menurut…','这':'ini','中国':'Tiongkok; China','中午':'tengah hari','住':'tinggal','桌子':'meja','字':'huruf; karakter Hanzi','昨天':'kemarin','做':'melakukan; membuat','坐':'duduk'
}

# High-confidence fixes for conspicuous machine-translation/formatting errors beyond HSK1.
FIX = {
'hsk2-0001':'partikel akhir untuk saran, persetujuan, atau pelunakan nada; bar (tempat minum/internet, menurut konteks)',
'hsk2-0002':'putih; cerah; kosong; tanpa hasil',
'hsk2-0006':'membandingkan; daripada (penanda perbandingan); memberi isyarat dengan tangan',
'hsk2-0007':'jangan; lain; berbeda; berpisah',
'hsk2-0009':'panjang; tumbuh; menjadi dewasa; kepala/pemimpin',
'hsk2-0010':'bernyanyi',
'hsk2-0013':'kali; urutan; tingkat berikutnya',
'hsk2-0028':'tinggi',
'hsk2-0032':'bus; bus umum',
'hsk2-0039':'hitam; gelap; singkatan untuk Heilongjiang',
'hsk2-0043':'telur ayam',
'hsk2-0049':'dekat; berdekatan dengan',
'hsk2-0071':'pintu; gerbang; bukaan; kata bantu bilangan untuk bidang ilmu/meriam tertentu',
'hsk2-0076':'perempuan; wanita',
'hsk2-0088':'matahari; hari; tanggal',
'hsk2-0090':'tubuh; kesehatan',
'hsk2-0134':'mendung; yin; teduh; sisi negatif/tersembunyi',
'hsk2-0137':'ikan',
'hsk2-0139':'olahraga; berolahraga; gerakan; kampanye',
'hsk2-0149':'berjalan; pergi; bergerak',
'hsk3-0039':'musim semi',
'hsk3-0048':'bumi; tanah; partikel 地 untuk membentuk keterangan cara',
'hsk3-0061':'betapa; alangkah; begitu…',
'hsk3-0064':'mengirim; menerbitkan; mengeluarkan; rambut (dibaca fà)',
'hsk3-0070':'membagi; bagian; menit; komponen; bagian yang menjadi hak',
'hsk3-0074':'pilek; masuk angin; terserang flu ringan',
'hsk3-0118':'mengajar; agama; ajaran',
'hsk3-0119':'tanduk; sudut; jiao (0,1 yuan); peran (teater, dibaca jué)',
'hsk3-0132':'lama (waktu)',
'hsk3-0141':'mulut; bukaan; kata bantu bilangan untuk anggota keluarga/sumur tertentu',
'hsk3-0146':'tua; lama; sering; berpengalaman',
'hsk3-0159':'kuda',
'hsk3-0163':'beras; nasi; meter',
'hsk3-0173':'burung',
'hsk3-0214':'sakit; nyeri; menyayangi',
'hsk3-0233':'barat',
'hsk3-0267':'menggunakan; memakai',
'hsk3-0270':'lagi; juga; dan… sekaligus',
'hsk3-0278':'panjang; tumbuh; menjadi dewasa; kepala/pemimpin',
'hsk3-0283':'hanya; cuma; kata bantu bilangan untuk burung atau hewan tertentu',
'hsk3-0287':'bahasa Mandarin; bahasa Tionghoa',
'hsk4-0001':'cinta romantis; kasih antara pasangan',
'hsk4-0078':'pisau; bilah',
'hsk4-0082':'jatuh; roboh; gagal; menuangkan; justru/sebaliknya (tergantung pelafalan)',
'hsk4-0095':'kehilangan; menjatuhkan; membuang',
'hsk4-0099':'pesan singkat; SMS',
'hsk4-0104':'dan; tetapi; sedangkan; sementara',
'hsk4-0136':'kering; bersih; melakukan (pada 干 gàn dalam konteks tertentu)',
'hsk4-0184':'api; marah/populer (menurut konteks)',
'hsk4-0199':'SPBU; pom bensin',
'hsk4-0201':'palsu; andaikan; libur/cuti (tergantung pelafalan)',
'hsk4-0225':'meskipun; walaupun; silakan saja/tanpa ragu (menurut konteks)',
'hsk4-0259':'kosong; langit; waktu luang (tergantung pelafalan)',
'hsk4-0268':'pedas',
'hsk4-0300':'rambut; bulu; mao (0,1 yuan)',
'hsk4-0306':'gratis; tanpa biaya',
'hsk4-0395':'ibu kota',
'hsk4-0396':'pertama-tama; pertama',
'hsk4-0418':'panggung; platform; meja; unit/mesin; Taiwan (singkatan, menurut konteks)',
'hsk4-0426':'kali/perjalanan; mengarungi air (tergantung pelafalan)',
'hsk4-0456':'tidak ada; tanpa; tidak',
'hsk4-0467':'harum; wangi; lezat/gurih',
'hsk4-0510':'halaman; lembar',
'hsk4-0545':'awan; berkata (gaya klasik); Yunnan (singkatan)',
'hsk4-0559':'tepat; pas; kebetulan; tepat pada waktunya',
'hsk4-0564':'mendukung; menopang; bertahan',
'hsk4-0572':'jari; menunjuk; merujuk pada',
'hsk4-0582':'berbalik; mengubah; meneruskan; berputar (tergantung pelafalan)',
'hsk4-0584':'berbalik; berubah; meneruskan; berputar/berotasi (tergantung pelafalan)',
'hsk4-0595':'sekitar; kira-kira; kiri dan kanan; memengaruhi/mengendalikan',
'hsk4-0599':'kata bantu bilangan untuk bangunan, gunung, jembatan; tempat duduk; alas',
'hsk5-0012':'meletakkan; menata; memajang; bergoyang; bandul',
'hsk5-0045':'mudah; nyaman; lalu/maka (gaya tulis); murah (dibaca pián)',
'hsk5-0052':'ekspresi wajah; menunjukkan perasaan',
'hsk5-0186':'pinjaman; kredit; memberikan pinjaman',
'hsk5-0208':'menunggu; menantikan',
'hsk5-0268':'persegi; arah; sisi; cara/metode',
'hsk5-0273':'bukan; non-; kesalahan/perbuatan salah; harus sekali (pola 非…不可)',
'hsk5-0287':'gila; liar; sangat antusias; tak terkendali',
'hsk5-0324':'akar; dasar; mendasar; sama sekali (sering dengan negasi)',
'hsk5-0345':'saham; surat saham',
'hsk5-0363':'terang; cerah; menjanjikan; kejujuran/keadilan',
'hsk5-0379':'buah; hasil; pencapaian',
'hsk5-0413':'membatasi; mengalokasikan; menggores; mendayung (tergantung pelafalan)',
'hsk5-0506':'cincin',
'hsk5-0613':'menelusuri; melihat sekilas; membaca secara cepat',
'hsk5-0616':'naga',
'hsk5-0635':'media; media massa',
'hsk5-0645':'luas; area',
'hsk5-0661':'model; model fesyen',
'hsk5-0699':'baskom; pot; wadah',
'hsk5-0706':'lembar; potong; keping; film/foto (tergantung pelafalan)',
'hsk5-0710':'kanal; saluran; frekuensi',
'hsk5-0736':'berutang; kurang; menguap',
'hsk5-0741':'merebut; merampas; berlomba mendapatkan; terburu-buru',
'hsk5-0745':'memotong; mengiris; sangat; sungguh-sungguh (tergantung pelafalan)',
'hsk5-0750':'hijau kebiruan; muda; Qinghai (singkatan)',
'hsk5-0782':'renminbi (RMB); mata uang Tiongkok',
'hsk5-0797':'perangkat lunak',
'hsk5-0874':'kepala; pertama; kata bantu bilangan untuk puisi/lagu',
'hsk5-0885':'angka; jumlah; menghitung; termasuk yang terbaik (tergantung pelafalan)',
'hsk5-0951':'meludah; memuntahkan/muntah (tergantung pelafalan)',
'hsk5-1013':'sistem; departemen; berhubungan dengan; mengikat (tergantung pelafalan)',
'hsk5-1038':'item; butir; jenis; jumlah; tengkuk/leher',
'hsk5-1055':'darah',
'hsk5-1104':'seumur hidup; sepanjang hayat',
'hsk5-1114':'yi, Batang Langit kedua; pihak B/kedua dalam penomoran tradisional',
'hsk5-1186':'naik (harga/air); mengembang/membengkak (tergantung pelafalan)',
'hsk5-1189':'menerima; menjamu; melayani tamu',
'hsk5-1213':'mendapatkan/menghasilkan uang; berjuang (tergantung pelafalan)',
'hsk5-1214':'cabang; menopang; membayar; kata bantu bilangan untuk benda panjang tertentu',
'hsk5-1215':'cek (bank)',
'hsk6-0064':'kekerasan; penggunaan kekuatan',
'hsk6-0084':'saya sendiri; orang yang bersangkutan; secara pribadi',
'hsk6-0129':'menahan (napas/urin); merasa tertahan atau sesak',
'hsk6-0217':'sekejap; sesaat',
'hsk6-0269':'menampung; mengisi; mengambil dengan sendok; makmur/agung (tergantung pelafalan)',
'hsk6-0272':'jingga/oranye; jeruk',
'hsk6-0324':'menjilat; menyanjung secara berlebihan',
'hsk6-0387':'masalah paling mendesak; prioritas utama',
'hsk6-0604':'wakil; sekunder; tambahan; kata bantu bilangan untuk set/pasangan tertentu',
'hsk6-0726':'Dewan Negara RRT; Departemen Luar Negeri AS (menurut konteks)',
'hsk6-0789':'kuncup bunga',
'hsk6-0841':'rahasia; informasi rahasia/terklasifikasi',
'hsk6-0955':'sampai; hingga (batas waktu tertentu)',
'hsk6-0970':'menambah keindahan pada sesuatu yang sudah baik; menyempurnakan',
'hsk6-1010':'mulai menjabat; menduduki jabatan',
'hsk6-1018':'situasi; keadaan',
'hsk6-1040':'luas; terbuka; memperluas wawasan',
'hsk6-1051':'menebang; memangkas',
'hsk6-1061':'mata pelajaran; subjek',
'hsk6-1108':'kerugian; defisit',
'hsk6-1161':'mengaitkan; asosiasi pikiran; Lenovo (nama perusahaan, menurut konteks)',
'hsk6-1214':'partikel untuk menegaskan hal yang dianggap jelas; “apa?” dalam ragam lisan tertentu',
'hsk6-1224':'kronis; berlangsung lambat',
'hsk6-1391':'toko/tempat tidur; menyebarkan/membentangkan (tergantung pelafalan)',
'hsk6-1432':'mencubit; memetik; mencengkeram',
'hsk6-1445':'prospek; pandangan ke depan; latar depan',
'hsk6-1503':'anjing',
'hsk6-1524':'orang lain; keluarga/rumah tangga; “saya” dalam ragam lisan bernuansa tertentu',
'hsk6-1539':'tetap; masih seperti semula',
'hsk6-1616':'melahirkan; reproduksi; membesarkan anak',
'hsk6-1628':'mengalami kecelakaan; mengalami insiden',
'hsk6-1667':'garis pandang; pandangan',
'hsk6-1729':'segera setelah itu; langsung',
'hsk6-1780':'atletik; cabang lintasan dan lapangan',
'hsk6-1886':'memberi makan; halo (telepon, tergantung pelafalan)',
'hsk6-1938':'sel (biologi)',
'hsk6-1942':'sempit; terbatas; berpikiran sempit',
'hsk6-1946':'maju; canggih; terdepan',
'hsk6-2110':'memeriksa dan menerima hasil/barang setelah verifikasi',
'hsk6-2116':'musik rock; rock and roll',
'hsk6-2190':'yang unggul bertahan, yang lemah tersisih; seleksi berdasarkan daya saing',
'hsk6-2208':'giok; jade',
'hsk6-2234':'operasi/perhitungan matematika',
'hsk6-2290':'tetap seperti biasa; sama seperti sebelumnya',
'hsk6-2375':'menyebabkan; mengakibatkan',
'hsk6-2396':'perahu',
'hsk6-2412':'penanggung jawab; memimpin/mengelola; supervisor',
'hsk6-2415':'paham; ideologi; -isme',
'hsk6-2437':'titik balik; perubahan arah; alur berbalik (plot twist)'
}

# Additional semantic cleanup for residual English-placeholder artifacts found by QA.
FIX.update({
'hsk3-0239':'percaya; yakin',
'hsk4-0102':'mengenai; tentang; bagi; sehubungan dengan',
'hsk4-0481':'kepercayaan diri; keyakinan',
'hsk4-0535':'dan; dengan; bersama; ikut serta (ragam formal, menurut konteks)',
'hsk5-0079':'berpartisipasi; ikut serta',
'hsk5-0251':'khawatir; merasa cemas',
'hsk5-0292':'pakaian; busana; kostum',
'hsk5-0595':'kepentingan; manfaat; keuntungan',
'hsk5-0628':'mantou; roti kukus',
'hsk5-1105':'begitu; sekali; apabila suatu keadaan terjadi',
'hsk5-1115':'serta; dan juga; selain itu',
'hsk5-1132':'menghadapi; menangani; mengatasi; mengerjakan sekadarnya',
'hsk5-1161':'bulat; bundar; yuan (satuan mata uang formal)',
'hsk5-1177':'menyalahkan; menegur; mengkritik',
'hsk6-0030':'memberi ucapan Tahun Baru; berkunjung untuk mengucapkan selamat Tahun Baru',
'hsk6-0254':'sesuai harapan; memuaskan hati',
'hsk6-0350':'memadukan; memasangkan; mencocokkan; kombinasi',
'hsk6-0384':'di hadapan seseorang; secara langsung/tatap muka',
'hsk6-0428':'menggigit atau menjepit sesuatu dengan mulut',
'hsk6-0458':'mengawasi dan mendesak agar tugas diselesaikan',
'hsk6-0515':'sisi sebaliknya; sisi negatif; aspek yang berlawanan',
'hsk6-0581':'melakukan sekadarnya; asal-asalan; menanggapi dengan setengah hati',
'hsk6-0599':'ikut menyetujui; menimpali; mengikuti pendapat orang lain',
'hsk6-0734':'memuaskan keinginan; merasa puas/ketagihan terpenuhi',
'hsk6-0830':'pantas menerima akibatnya; memang seharusnya',
'hsk6-0942':'beradu; bersaing; menguji kekuatan',
'hsk6-1019':'membatasi; keterbatasan; terkungkung pada ruang lingkup tertentu',
'hsk6-1089':'mengancingkan; mengikat; menahan/menyita; memotong jumlah; diskon; menekuk/menelungkupkan (menurut konteks)',
'hsk6-1107':'memperlakukan dengan tidak adil; merugikan seseorang',
'hsk6-1220':'mengeluh; menyalahkan; merasa kesal terhadap',
'hsk6-1228':'bingung; tidak tahu harus bagaimana; tidak memahami keadaan',
'hsk6-1252':'dengan terpaksa; pas-pasan; memaksakan; enggan',
'hsk6-1337':'membuang; meninggalkan; mengabaikan',
'hsk6-1449':'memengaruhi secara perlahan dan tanpa disadari',
'hsk6-1533':'menetapkan; meyakini dengan pasti; menganggap sebagai',
'hsk6-1652':'memberi isyarat; mengisyaratkan; memberi tanda',
'hsk6-1744':'membentangkan; lapak/kios; menghampar; kata bantu bilangan untuk genangan tertentu',
'hsk6-1765':'mengingatkan; memberi petunjuk; menunjukkan; petunjuk',
'hsk6-1900':'memfitnah; menjebak dengan tuduhan/bukti palsu',
'hsk6-2165':'perangkat audio; pengeras suara; tata suara; akustik',
'hsk6-2181':'atas undangan; memenuhi undangan',
'hsk6-2269':'mendapat manfaat karena hubungan dengan orang/hal lain',
'hsk6-2316':'berusaha membuktikan kemampuan; berjuang agar tidak mengecewakan',
})

PINYIN_FIX={'hsk1-0068':'nǎ','hsk6-1628':'shīshì'}

def clean(s:str)->str:
    s=str(s or '').replace('|',';')
    s=re.sub(r'\s*\(?\s*Kangxi\s+radikal\s*\d+\s*\)?','',s,flags=re.I)
    s=re.sub(r'\s*\(?\s*kangxi\s+radical\s*\d+\s*\)?','',s,flags=re.I)
    s=re.sub(r'\bMW\b','kata bantu bilangan',s,flags=re.I)
    s=re.sub(r'\bukuran? kata\b','kata bantu bilangan',s,flags=re.I)
    replacements={
      'GATE':'gerbang','Blade':'bilah','Dime':'sepersepuluh yuan','Owe':'berutang','Rush':'terburu-buru',
      'Stand by':'mendukung','Track and Field.':'atletik','Rock and Roll.':'musik rock','Survival of the fittest':'seleksi berdasarkan daya saing',
      'ABBR.':'singkatan','ABBR':'singkatan','Prc':'RRT','I.E.':'yaitu','i.e.':'yaitu'
    }
    for a,b in replacements.items(): s=s.replace(a,b)
    s=re.sub(r'\s+',' ',s).strip(' ;,.')
    # Remove unmatched edge parentheses caused by machine translation, without inventing semantics.
    while s.startswith('(') and s.count('(')>s.count(')'): s=s[1:].lstrip()
    while s.endswith(')') and s.count(')')>s.count('('): s=s[:-1].rstrip()
    # If still unbalanced, drop only unmatched punctuation.
    if s.count('(')!=s.count(')'):
        if s.count('(')>s.count(')'): s=s.replace('(','')
        else: s=s.replace(')','')
    parts=[]; seen=set()
    for p in [x.strip(' .') for x in s.split(';')]:
        if not p: continue
        k=p.casefold()
        if k not in seen: seen.add(k);parts.append(p)
    return '; '.join(parts)

data=json.loads(SRC.read_text(encoding='utf-8'))
reviewed_path=ROOT/'data/vocabulary-corrections.json'
reviewed=json.loads(reviewed_path.read_text(encoding='utf-8')) if reviewed_path.exists() else {}
changes=[]
for w in data['vocabulary']:
    before_p=w.get('pinyin','');before_i=w.get('indonesia','')
    after_i=clean(before_i)
    reason=[]
    if w['level']=='HSK1' and w['hanzi'] in HSK1:
        after_i=HSK1[w['hanzi']]; reason.append('curated_hsk1')
    if w['id'] in FIX:
        after_i=FIX[w['id']]; reason.append('curated_high_confidence')
    if w['id'] in reviewed:
        correction=reviewed[w['id']]
        if correction['hanzi']!=w['hanzi']: raise ValueError(f"Koreksi tidak sesuai untuk {w['id']}")
        after_i=correction['indonesia']; reason.append('reviewed_correction')
        if 'english' in correction: w['english']=correction['english']
    after_p=PINYIN_FIX.get(w['id'],before_p)
    if after_p!=before_p: reason.append('pinyin_typo')
    if after_i!=before_i and not reason: reason.append('normalization')
    w['indonesia']=after_i; w['pinyin']=after_p
    if reason or after_i!=before_i or after_p!=before_p:
        changes.append([w['id'],w['level'],w['hanzi'],before_p,after_p,before_i,after_i,','.join(reason or ['normalization'])])

data['version']='2.1.0-v8-audited'
data['audit']={
  'scope':'All 5001 entries structurally normalized; HSK1 fully curated; conspicuous high-confidence semantic/machine-translation errors across HSK2-HSK6 corrected without changing vocabulary membership.',
  'referencePolicy':'Hanzi/pinyin/English are cross-check targets against CC-CEDICT; Indonesian glosses are editorial Indonesian learning glosses. Ambiguous polysemy is preserved rather than guessed.',
  'sources':['CC-CEDICT (editor-reviewed Chinese-English reference)','Original HSK 1-6 vocabulary PDF bundled with this project'],
  'changedEntries':len(changes)
}
OUT.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
WRAP.write_text('window.TSINGSHAN_VOCAB_DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8')

fields=['id','level','number','hanzi','pinyin','english','indonesia','sourceExample','sourcePage']
with CSV.open('w',encoding='utf-8-sig',newline='') as f:
    wr=csv.DictWriter(f,fieldnames=fields);wr.writeheader()
    for w in data['vocabulary']:wr.writerow({k:w.get(k,'') for k in fields})
with REPORT.open('w',encoding='utf-8-sig',newline='') as f:
    wr=csv.writer(f);wr.writerow(['id','level','hanzi','pinyin_before','pinyin_after','indonesia_before','indonesia_after','reason']);wr.writerows(changes)
print(f'Vocab total: {len(data["vocabulary"])}; entries changed: {len(changes)}')
print('SHA256:',hashlib.sha256(OUT.read_bytes()).hexdigest())
