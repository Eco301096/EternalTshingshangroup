(function(){
'use strict';

const rawKangxi=`
1|1|一|yī|satu
2|1|丨|gǔn|garis vertikal
3|1|丶|zhǔ|titik
4|1|丿|piě|garis miring kiri
5|1|乙|yǐ|lengkung / kedua
6|1|亅|jué|kait
7|2|二|èr|dua
8|2|亠|tóu|tutup / kepala
9|2|人 / 亻|rén|orang
10|2|儿|ér|anak / kaki
11|2|入|rù|masuk
12|2|八|bā|delapan
13|2|冂|jiōng|batas / pinggir
14|2|冖|mì|penutup
15|2|冫|bīng|es
16|2|几|jǐ|meja kecil
17|2|凵|kǎn|wadah terbuka
18|2|刀 / 刂|dāo|pisau
19|2|力|lì|tenaga
20|2|勹|bāo|membungkus
21|2|匕|bǐ|sendok / belati
22|2|匚|fāng|kotak
23|2|匸|xì|kotak tertutup
24|2|十|shí|sepuluh
25|2|卜|bǔ|ramalan
26|2|卩|jié|segel
27|2|厂|hǎn|tebing
28|2|厶|sī|pribadi
29|2|又|yòu|tangan lagi
30|3|口|kǒu|mulut
31|3|囗|wéi|kotak besar
32|3|土|tǔ|tanah
33|3|士|shì|sarjana
34|3|夂|zhǐ|pergi perlahan
35|3|夊|suī|berjalan lambat
36|3|夕|xī|malam
37|3|大|dà|besar
38|3|女|nǚ|perempuan
39|3|子|zǐ|anak
40|3|宀|mián|atap
41|3|寸|cùn|inci
42|3|小|xiǎo|kecil
43|3|尢|wāng|pincang
44|3|尸|shī|mayat
45|3|屮|chè|tunas
46|3|山|shān|gunung
47|3|巛|chuān|sungai
48|3|工|gōng|kerja
49|3|己|jǐ|diri sendiri
50|3|巾|jīn|kain
51|3|干|gān|kering
52|3|幺|yāo|kecil
53|3|广|guǎng|bangunan
54|3|廴|yǐn|berjalan jauh
55|3|廾|gǒng|dua tangan
56|3|弋|yì|panah
57|3|弓|gōng|busur
58|3|彐|jì|moncong babi
59|3|彡|shān|garis rambut
60|3|彳|chì|langkah
61|4|心 / 忄|xīn|hati / perasaan
62|4|戈|gē|tombak
63|4|户|hù|pintu rumah
64|4|手 / 扌|shǒu|tangan
65|4|支|zhī|cabang
66|4|攴 / 攵|pū|pukulan
67|4|文|wén|tulisan
68|4|斗|dǒu|gayung
69|4|斤|jīn|kapak
70|4|方|fāng|arah
71|4|无|wú|tidak ada
72|4|日|rì|matahari
73|4|曰|yuē|berkata
74|4|月|yuè|bulan
75|4|木|mù|pohon
76|4|欠|qiàn|menguap / kurang
77|4|止|zhǐ|berhenti
78|4|歹|dǎi|kematian
79|4|殳|shū|senjata
80|4|毋|wú|jangan
81|4|比|bǐ|banding
82|4|毛|máo|rambut
83|4|氏|shì|marga
84|4|气|qì|udara
85|4|水 / 氵|shuǐ|air
86|4|火 / 灬|huǒ|api
87|4|爪 / 爫|zhǎo|cakar
88|4|父|fù|ayah
89|4|爻|yáo|garis heksagram
90|4|爿|qiáng|papan
91|4|片|piàn|keping
92|4|牙|yá|gigi
93|4|牛 / 牜|niú|sapi
94|4|犬 / 犭|quǎn|anjing
95|5|玄|xuán|misterius
96|5|玉 / 王|yù|giok
97|5|瓜|guā|melon
98|5|瓦|wǎ|genteng
99|5|甘|gān|manis
100|5|生|shēng|hidup
101|5|用|yòng|memakai
102|5|田|tián|sawah
103|5|疋|pǐ|kain
104|5|疒|nè|penyakit
105|5|癶|bō|kaki
106|5|白|bái|putih
107|5|皮|pí|kulit
108|5|皿|mǐn|wadah
109|5|目|mù|mata
110|5|矛|máo|tombak
111|5|矢|shǐ|panah
112|5|石|shí|batu
113|5|示 / 礻|shì|roh
114|5|禸|róu|jejak
115|5|禾|hé|padi
116|5|穴|xué|gua
117|5|立|lì|berdiri
118|6|竹|zhú|bambu
119|6|米|mǐ|beras
120|6|糸 / 纟|mì|benang
121|6|缶|fǒu|kendi
122|6|网 / 罒|wǎng|jaring
123|6|羊|yáng|domba
124|6|羽|yǔ|bulu
125|6|老|lǎo|tua
126|6|而|ér|tetapi
127|6|耒|lěi|bajak
128|6|耳|ěr|telinga
129|6|聿|yù|kuas tulis
130|6|肉 / 月|ròu|daging
131|6|臣|chén|menteri
132|6|自|zì|diri
133|6|至|zhì|sampai
134|7|臼|jiù|lesung
135|7|舌|shé|lidah
136|7|舛|chuǎn|salah langkah
137|7|舟|zhōu|perahu
138|7|艮|gèn|berhenti
139|7|色|sè|warna
140|7|艸 / 艹|cǎo|rumput
141|7|虍|hū|harimau
142|7|虫|chóng|serangga
143|7|血|xuè|darah
144|7|行|xíng|berjalan
145|7|衣 / 衤|yī|pakaian
146|7|襾|yà|penutup
147|8|見 / 见|jiàn|melihat
148|8|角|jiǎo|tanduk
149|8|言 / 讠|yán|kata
150|8|谷|gǔ|lembah
151|8|豆|dòu|kacang
152|8|豕|shǐ|babi
153|8|豸|zhì|hewan
154|8|貝 / 贝|bèi|kerang / uang
155|8|赤|chì|merah
156|8|走|zǒu|berjalan
157|8|足|zú|kaki
158|8|身|shēn|tubuh
159|8|車 / 车|chē|kendaraan
160|8|辛|xīn|pahit
161|8|辰|chén|waktu
162|8|辵 / 辶|chuò|berjalan
163|9|邑 / 阝|yì|kota
164|9|酉|yǒu|alkohol
165|9|釆|biàn|membedakan
166|9|里|lǐ|desa
167|10|金 / 钅|jīn|logam
168|10|長 / 长|cháng|panjang
169|10|門 / 门|mén|pintu
170|10|阜 / 阝|fù|bukit
171|10|隶|lì|budak
172|11|隹|zhuī|burung kecil
173|11|雨|yǔ|hujan
174|11|青|qīng|biru / hijau
175|11|非|fēi|salah
176|12|面|miàn|wajah
177|12|革|gé|kulit
178|12|韋 / 韦|wéi|kulit lunak
179|13|韭|jiǔ|daun bawang
180|13|音|yīn|suara
181|13|頁 / 页|yè|kepala
182|13|風 / 风|fēng|angin
183|13|飛 / 飞|fēi|terbang
184|13|食 / 饣|shí|makanan
185|13|首|shǒu|kepala
186|13|香|xiāng|harum
187|14|馬 / 马|mǎ|kuda
188|14|骨|gǔ|tulang
189|14|高|gāo|tinggi
190|14|髟|biāo|rambut panjang
191|14|鬥|dòu|bertarung
192|14|鬯|chàng|anggur ritual
193|14|鬲|gé|periuk
194|15|鬼|guǐ|hantu
195|15|魚 / 鱼|yú|ikan
196|15|鳥 / 鸟|niǎo|burung
197|15|鹵 / 卤|lǔ|garam
198|15|鹿|lù|rusa
199|15|麥 / 麦|mài|gandum
200|15|麻|má|rami
201|16|黃 / 黄|huáng|kuning
202|16|黍|shǔ|millet
203|16|黑|hēi|hitam
204|16|黹|zhǐ|bordir
205|17|黽 / 黾|mǐn|katak
206|17|鼎|dǐng|kuali
207|17|鼓|gǔ|drum
208|17|鼠|shǔ|tikus
209|18|鼻|bí|hidung
210|18|齊 / 齐|qí|rapi
211|19|齒 / 齿|chǐ|gigi
212|20|龍 / 龙|lóng|naga
213|21|龜 / 龟|guī|kura-kura
214|21|龠|yuè|seruling kuno`;

const kangxi=rawKangxi.trim().split('\n').map(line=>{
  const [no,strokes,radical,pinyin,meaning]=line.split('|');
  return {no:Number(no),strokes:Number(strokes),radical,pinyin,meaning};
});

const essentials=[
  {key:'person',radical:'人 / 亻',pinyin:'rén',meaning:'orang',group:'Manusia & tubuh',hint:'Sering muncul pada karakter yang berkaitan dengan orang atau tindakan manusia.',examples:[['你','nǐ','kamu'],['他','tā','dia']]},
  {key:'mouth',radical:'口',pinyin:'kǒu',meaning:'mulut',group:'Manusia & tubuh',hint:'Sering berkaitan dengan mulut, suara, atau aktivitas berbicara dan makan.',examples:[['吃','chī','makan'],['唱','chàng','bernyanyi']]},
  {key:'water',radical:'氵 (水)',pinyin:'shuǐ',meaning:'air',group:'Alam',hint:'Bentuk samping 氵 adalah variasi dari 水. Banyak karakter terkait cairan atau air.',examples:[['河','hé','sungai'],['海','hǎi','laut'],['洗','xǐ','mencuci']]},
  {key:'wood',radical:'木',pinyin:'mù',meaning:'kayu / pohon',group:'Alam',hint:'Sering membantu mengenali nama pohon, tumbuhan, atau benda dari kayu.',examples:[['林','lín','hutan'],['森','sēn','rimba']]},
  {key:'fire',radical:'火 / 灬',pinyin:'huǒ',meaning:'api',group:'Alam',hint:'灬 adalah bentuk api yang sering ditempatkan di bawah karakter.',examples:[['热','rè','panas'],['烧','shāo','membakar']]},
  {key:'grass',radical:'艹',pinyin:'cǎo',meaning:'rumput / tanaman',group:'Alam',hint:'Biasanya muncul pada nama tumbuhan, bunga, obat, atau bahan nabati.',examples:[['花','huā','bunga'],['茶','chá','teh']]},
  {key:'sun',radical:'日',pinyin:'rì',meaning:'matahari',group:'Alam',hint:'Dapat terkait matahari, waktu, terang, atau keadaan sehari-hari.',examples:[['明','míng','terang'],['时','shí','waktu']]},
  {key:'moon',radical:'月',pinyin:'yuè',meaning:'bulan',group:'Alam',hint:'Dalam beberapa karakter, 月 juga muncul sebagai bentuk yang berkaitan dengan daging/tubuh.',examples:[['明','míng','terang'],['朋','péng','teman']]},
  {key:'rain',radical:'雨',pinyin:'yǔ',meaning:'hujan',group:'Alam',hint:'Muncul pada kata yang berkaitan dengan hujan atau cuaca.',examples:[['雪','xuě','salju'],['雷','léi','guntur']]},
  {key:'woman',radical:'女',pinyin:'nǚ',meaning:'perempuan',group:'Manusia & tubuh',hint:'Sering muncul pada karakter yang berkaitan dengan perempuan atau keluarga.',examples:[['妈','mā','ibu'],['好','hǎo','baik']]},
  {key:'heart',radical:'心 / 忄',pinyin:'xīn',meaning:'hati / perasaan',group:'Manusia & tubuh',hint:'忄 adalah bentuk samping dari 心. Sering terkait emosi dan pikiran.',examples:[['想','xiǎng','berpikir / rindu'],['快','kuài','cepat / gembira']]},
  {key:'hand',radical:'手 / 扌',pinyin:'shǒu',meaning:'tangan',group:'Manusia & tubuh',hint:'扌 adalah bentuk samping dari 手. Banyak muncul pada tindakan memakai tangan.',examples:[['打','dǎ','memukul'],['拿','ná','mengambil']]},
  {key:'eye',radical:'目',pinyin:'mù',meaning:'mata',group:'Manusia & tubuh',hint:'Sering membantu mengenali karakter seputar melihat dan mata.',examples:[['看','kàn','melihat'],['睛','jīng','bola mata']]},
  {key:'speech',radical:'言 / 讠',pinyin:'yán',meaning:'kata / ucapan',group:'Komunikasi & gerak',hint:'讠 adalah bentuk sederhana ketika radikal kata berada di sisi kiri.',examples:[['说','shuō','berbicara'],['语','yǔ','bahasa']]},
  {key:'roof',radical:'宀',pinyin:'mián',meaning:'atap',group:'Benda & tempat',hint:'Sering muncul pada karakter yang berkaitan dengan rumah, ruang, atau keadaan di dalam.',examples:[['家','jiā','rumah / keluarga'],['安','ān','aman']]},
  {key:'earth',radical:'土',pinyin:'tǔ',meaning:'tanah',group:'Benda & tempat',hint:'Dapat terkait tanah, tempat, atau bahan dari bumi.',examples:[['地','dì','tanah / tempat'],['坐','zuò','duduk']]},
  {key:'mountain',radical:'山',pinyin:'shān',meaning:'gunung',group:'Benda & tempat',hint:'Bentuknya menyerupai tiga puncak gunung.',examples:[['岩','yán','batu karang'],['岁','suì','usia / tahun']]},
  {key:'walk',radical:'辶',pinyin:'chuò',meaning:'berjalan',group:'Komunikasi & gerak',hint:'Bentuk 辶 biasanya muncul di sisi kiri atau bawah dan menandakan gerak atau perjalanan.',examples:[['这','zhè','ini'],['过','guò','melewati']]},
  {key:'metal',radical:'金 / 钅',pinyin:'jīn',meaning:'logam',group:'Benda & tempat',hint:'钅 adalah bentuk sederhana pada sisi kiri karakter.',examples:[['钱','qián','uang'],['钟','zhōng','jam / lonceng']]},
  {key:'door',radical:'門 / 门',pinyin:'mén',meaning:'pintu',group:'Benda & tempat',hint:'门 adalah bentuk sederhana dari 門 dan sering muncul pada ruang atau kegiatan di pintu.',examples:[['问','wèn','bertanya'],['间','jiān','ruang']]},
  {key:'vehicle',radical:'車 / 车',pinyin:'chē',meaning:'kendaraan',group:'Benda & tempat',hint:'车 adalah bentuk sederhana dari 車 dan terkait kendaraan atau roda.',examples:[['车','chē','kendaraan'],['轮','lún','roda']]},
  {key:'food',radical:'食 / 饣',pinyin:'shí',meaning:'makanan',group:'Benda & tempat',hint:'饣 adalah bentuk sederhana pada sisi kiri karakter.',examples:[['饭','fàn','nasi / makanan'],['饮','yǐn','minum']]},
  {key:'dog',radical:'犬 / 犭',pinyin:'quǎn',meaning:'anjing',group:'Hewan & kehidupan',hint:'犭 adalah bentuk sisi kiri dari 犬. Banyak muncul pada nama hewan.',examples:[['狗','gǒu','anjing'],['猫','māo','kucing']]},
  {key:'thread',radical:'糸 / 纟',pinyin:'mì',meaning:'benang',group:'Benda & tempat',hint:'纟 adalah bentuk sederhana dari 糸 pada sisi kiri karakter.',examples:[['红','hóng','merah'],['线','xiàn','benang / garis']]},
  {key:'bamboo',radical:'竹 / ⺮',pinyin:'zhú',meaning:'bambu',group:'Alam',hint:'Bentuk ⺮ lazim muncul di bagian atas dan kerap menandai benda berbahan bambu.',examples:[['笔','bǐ','pena'],['筷','kuài','sumpit']]},
  {key:'riceplant',radical:'禾',pinyin:'hé',meaning:'padi',group:'Alam',hint:'Sering berkaitan dengan tanaman padi, hasil panen, atau musim.',examples:[['种','zhǒng','menanam / jenis'],['秋','qiū','musim gugur']]},
  {key:'rice',radical:'米',pinyin:'mǐ',meaning:'beras',group:'Alam',hint:'Muncul pada makanan atau bahan yang berkaitan dengan beras dan butiran.',examples:[['粉','fěn','tepung'],['粒','lì','butir']]},
  {key:'field',radical:'田',pinyin:'tián',meaning:'sawah',group:'Alam',hint:'Bentuknya menyerupai petak sawah.',examples:[['男','nán','laki-laki'],['界','jiè','batas / dunia']]},
  {key:'insect',radical:'虫',pinyin:'chóng',meaning:'serangga',group:'Hewan & kehidupan',hint:'Sering muncul pada nama serangga, hewan kecil, atau reptil.',examples:[['蚂','mǎ','semut'],['蛇','shé','ular']]},
  {key:'bird',radical:'鳥 / 鸟',pinyin:'niǎo',meaning:'burung',group:'Hewan & kehidupan',hint:'鸟 adalah bentuk sederhana dari 鳥 dan muncul pada nama burung.',examples:[['鸡','jī','ayam'],['鸭','yā','bebek']]},
  {key:'horse',radical:'馬 / 马',pinyin:'mǎ',meaning:'kuda',group:'Hewan & kehidupan',hint:'马 adalah bentuk sederhana dari 馬 dan sering berkaitan dengan kuda atau menunggang.',examples:[['骑','qí','menunggang'],['驾','jià','mengemudikan']]}
];

window.TSINGSHAN_RADICAL_DATA={
  title:'偏旁学习 · Pembelajaran Radikal',
  kangxi,
  essentials,
  sourceNote:'Materi ringkas dan daftar 214 radikal Kangxi disusun dari Radikal.pdf yang diberikan.'
};
})();
