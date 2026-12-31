# Kamus dan penerjemah Mandarin–Indonesia
## Tahap 0 · Usulan untuk Tsingshan Mandarin

**Keputusan yang diminta** — Setujui Fase 1 di lingkungan uji terpisah, dengan data contoh buatan dan layanan berbayar tetap nonaktif. Publikasi produksi memerlukan hasil uji dan persetujuan berikutnya. Status implementasi dan bukti uji tersedia di [PROGRESS.md](PROGRESS.md).

Tujuan pertama adalah membantu pembaca memahami kalimat. Contohnya, pembaca dapat memilih 粉丝 pada 先把粉丝泡软。 dan melihat arti **soun**, lalu membandingkannya dengan **penggemar** pada 她是我的粉丝。 Teks asli tetap tersedia selama pengguna berpindah tab. Orang yang hanya memerlukan arti kata tetap bisa membuka kamus secara lokal.

### 1 · Bagian aplikasi yang dipertahankan

| Komponen saat ini | Keputusan |
|---|---|
| Dua halaman HTML identik, menu samping, logo, warna hijau–emas dan PWA | Tambah satu rute di menu lama, gunakan elemen yang sama pada kedua halaman. Pertahankan ikon, jalur relatif, nama berkas dan mode tanpa jaringan. |
| `assets/js/search.js` dan data HSK | Pakai `VocabIndex.build`, `hydrate`, pencarian variasi Hanzi, pinyin dan arti. Pertahankan ID per baris untuk progres. Ambil makna dari sumber yang cocok, termasuk dua ID 粉丝. |
| `mandarin.js`, `input.js`, `detail.js`, `indonesia.js` | Pakai perutean MD, panel kata, tulisan tangan, pencarian balik, salin dan fasilitas audio. Hindari fungsi riwayat lama untuk teks yang ditempel. |
| `grammar.js`, `training.js`, `personal.js` | Tautkan pola yang tersedia. Gunakan koleksi, jadwal pengulangan, statistik, permainan serta ekspor yang ada. Pertahankan akses lama untuk tamu. |
| `storage.js`, `auth.js`, `sync.js` dan `firestore.rules` | Pertahankan profil, autentikasi Google, sinkronisasi per bagian, penghapusan dan aturan pemilik. Jangan menduplikasi akun. |
| Ujian, audio, PDF, radikal dan materi pelatihan | Tidak perlu migrasi. Pertahankan jumlah soal, mode menulis, jam, status hafalan dan rekaman asli. |

### 2 · Alur penggunaan

1. Pilih Mandarin → Indonesia atau Indonesia → Mandarin. Ketik, tempel, tukar arah atau pilih sebagian teks. Saat menukar bahasa, gunakan hasil yang sudah tersedia sebagai masukan baru dan simpan draf sebelumnya di memori tab. Tampilkan pratinjau bagian yang akan dikirim. Hanya pilihan itu yang dikirim, tanpa teks di luar seleksi.
2. Pilih **词语翻译 · Kata**, **句子翻译 · Kalimat** atau **段落翻译 · Paragraf**. Kata mencakup frasa, singkatan dan idiom. Paragraf memiliki terjemahan utuh serta daftar kalimat yang dapat dibuka satu per satu. Beralih tampilan pada hasil yang sama tidak menghabiskan kuota.
3. Gunakan empat tab. **Terjemahan** menampilkan sumber, hasil, salin dan pelafalan. **Kosakata** menampilkan makna kontekstual, kelas kata, pilihan lain, sinonim dan antonim yang sesuai, kolokasi serta contoh Hanzi–pinyin–Indonesia. **Hanzi** memakai data radikal dan goresan. **Tata Bahasa** menampilkan pola, teks asli dan revisi berdampingan atau bertumpuk, alasan, contoh lain dan tombol terapkan per saran.
4. Gunakan Hanzi sederhana sebagai standar. Untuk tradisional, gunakan varian yang didukung kamus dan pertahankan teks masukan aslinya. Tampilkan transliterasi bernada di atas Hanzi dengan elemen `ruby/rt` yang dapat disembunyikan. Bacaan netral tanpa tanda nada. Satu tombol kata membuka kartu lengkap. Tandai kata penting dengan garis dan warna, sertakan label teks. Gunakan kartu sendiri sesuai tema Tsingshan.
5. Tampilkan **Dengarkan**, **Salin**, **Simpan**, **Favorit** dan **Tambah ke kartu belajar** dengan keterangan dan fokus jelas. Pilih suara `zh-CN` yang tersedia setelah daftar suara dimuat. Jika tidak ada, tampilkan “Suara Mandarin belum tersedia di perangkat ini.” Beri tahu bila suara memerlukan jaringan. Hentikan pembacaan saat teks berubah. Simpan hanya pilihan eksplisit ke profil yang benar setelah login.
6. Sediakan keadaan memuat, batal, hasil sebagian, habis kuota dan gangguan jaringan. Batalkan permintaan lama saat masukan berubah dan abaikan jawaban terlambat. Pada layar sempit, susun vertikal tanpa geser mendatar. Uji tab dengan panah, Enter, Esc, pembaca layar, kontras, ukuran sentuh, fokus kembali dan pembesaran 200%.

### 3 · Arsitektur dan batas data

```text
GitHub · kode, pengujian dan versi materi
  └─ Pages · aplikasi lama + kamus + pelajaran + rekaman asli
       ├─ peramban · indeks lokal, pemisahan awal, pilihan dan kartu
       ├─ Firebase Auth Google → Firestore milik pengguna (aturan lama)
       └─ HTTPS POST → Worker API terpisah
            ├─ otorisasi, pembatasan, validasi dan kamus publik terverifikasi
            ├─ Durable Object · reservasi kuota atomik
            ├─ Gemini · hanya konteks yang diperlukan dan diizinkan
            └─ Firestore REST · versi, kontribusi dan moderasi (Fase 2)
```

**Penerapan.** Simpan kode Worker ke direktori khusus dengan konfigurasi uji dan produksi yang terpisah. Jalankan dari direktori API tanpa mengunggah isi akar situs sebagai aset. Proses Cloudflare lama gagal karena berkas audio lebih besar dari [batas aset Workers](https://developers.cloudflare.com/workers/static-assets/limits/). Biarkan Pages melayani media asli. R2 hanya layak dipertimbangkan jika hak distribusi, kebutuhan dan anggaran telah disetujui. Jangan mengubah pemicu produksi, domain, DNS atau proyek Firebase ketika menguji.

**Urutan kerja.** Cari di data lokal, lalu lapisan publik terverifikasi menurut ID dan versi. Untuk kata yang sudah terjawab, selesai secara lokal. Gunakan indeks ringkas yang dihasilkan dari sumber yang sama di tahap pembuatan Worker, periksa ukuran hasil dan kesamaan versinya. Jangan mempercayai status atau ID yang dikirim peramban. Jika masih ada ambiguitas, mintalah izin dan kirim satu permintaan terstruktur untuk bagian yang relevan. Cocokkan hasil di server dan gabungkan data leksikal sebelum ditampilkan. Jangan meminta model menghasilkan ulang informasi yang telah diketahui.

#### Pemisahan kata dan pelafalan

- Simpan teks persis seperti yang diterima. Gunakan batas awal inklusif dan akhir eksklusif dalam **titik kode Unicode** mulai dari 0. Buat tabel konversi indeks UTF-16 untuk seleksi peramban. Tolak Unicode cacat serta pemotongan di tengah grafem. Normalisasi hanya salinan pencarian dengan pemetaan balik. Uji tanda nada gabungan, karakter tambahan, emoji, spasi, CRLF dan tanda baca berulang.
- Pertahankan `segment` lama untuk saran. Untuk teks, bangun kandidat dari indeks awalan, bentuk tradisional, idiom, singkatan dan batas kalimat. Pilih jalur terbaik dengan pemrograman dinamis berdasarkan kecocokan utuh, pembacaan, kelas kata dan konteks sekitar. Pertahankan alternatif dengan nilai berdekatan. Jangan menghilangkan kata yang diulang. Token yang belum dikenal, pemisah dan tanda baca juga mempunyai rentang.
- Utamakan 植物学家 zhíwùxuéjiā (ahli botani). Tampilkan 植物学 (botani) dan 植物 (tumbuhan) sebagai uraian di kartu, tanpa menumpuk rentang utama. Hubungkan 环保 huánbǎo dengan 环境保护, 高铁 gāotiě dengan 高速铁路, serta 交管 jiāoguǎn dengan 交通管理. Konteks membedakan jalur kereta cepat dan moda transportasinya. Masukkan ke pelengkap bersumber setelah peninjauan, tanpa memalsukan ID atau tingkat HSK.
- Gunakan bacaan per makna. Contoh uji meliputi 银行 háng dan 行吗 xíng, 很重 zhòng dan 重新 chóng, 跑得快 de, 得去 děi, 得奖 dé, 认真地 de dan 地上 dì, 下雨了 le dan 了解 liǎo. Pertahankan pinyin kamus terpisah dari pelafalan kalimat jika terjadi perubahan nada. Jika ragu, tampilkan pilihan dan label “Perlu diperiksa”.
- Pisahkan paragraf pada batas kalimat dan kutipan, jaga nama, angka dan istilah tetap konsisten. Tampilkan perkiraan jumlah bagian dan sisa kuota sebelum mengirim. Jika kalimat terlalu panjang, potong pada klausa atau batas grafem. Bawa konteks ringkas dari bagian sebelumnya hanya dalam pilihan yang diizinkan. Jumlahkan konteks dan teks baru dalam batas 1.500 titik kode. Jangan mengulang konteks dalam hasil. Setiap bagian selesai punya posisi dalam draf lokal. Jika terputus, tampilkan hanya bagian yang berhasil dan tawarkan lanjut saat kuota tersedia.

#### Pemeriksaan tata bahasa

Teks asal selalu utuh. Tandai kesalahan ejaan, diksi, urutan dan pola dengan label **Kesalahan**. Saran gaya diberi label **Lebih alami**. Untuk kalimat benar, kembalikan teks yang sama dan daftar koreksi kosong. Periksa setiap penggantian terhadap teks asli, lalu terapkan dari kanan ke kiri. Indeks pinyin dan arti hasil revisi berdiri sendiri. Jangan menetapkan bacaan atau arti rekaan untuk salah ketik.

| Kasus uji | Hasil yang diharapkan |
|---|---|
| 我吃饭让后洗澡。 | Ganti `[3,5)` 让后 dengan 然后 karena salah tulis. Sisipkan ， di posisi 3 sebagai saran keterbacaan. Hasil jika keduanya diterima adalah 我吃饭，然后洗澡。 |
| 我吃饭，然后洗澡。 | Wǒ chīfàn, ránhòu xǐzǎo. Saya makan, lalu mandi. Biarkan kalimat tetap utuh. |
| A，然后 B | 然后 menunjukkan urutan. 我先喝水，然后出门。 Wǒ xiān hē shuǐ, ránhòu chūmén. Saya minum air dulu, lalu berangkat. |
| 我昨天去学校了。 | Pertahankan posisi waktu dan 了. Hindari koreksi yang hanya menukar dua susunan yang sama-sama wajar. |

### 4 · Kontrak JSON v1

**Permintaan.** Gunakan `POST /v1/analyze` melalui HTTPS. Hanya menerima `application/json`, maksimum 32 KiB sebelum penguraian. Batas teks 1–1.500 titik kode termasuk konteks, tanpa membuang spasi bermakna. Tolak isi kosong, properti asing, tipe salah, ID yang dipakai ulang dan struktur bertumpuk. Gunakan ID acak baru per bagian. Untuk pengguna terdaftar, tambahkan `Authorization: Bearer <Firebase ID token>`. Untuk tamu, gunakan tiket sementara yang ditandatangani server di header khusus. Keduanya saling eksklusif.

```json
{
  "version": 1,
  "requestId": "4db9e97f-1ea2-460f-a770-0926db364b9c",
  "direction": "zh-id",
  "mode": "word",
  "script": "Hans",
  "sourceText": "粉丝",
  "context": "",
  "checkGrammar": false,
  "allowExternalAI": false
}
```

`direction` menerima `zh-id` atau `id-zh`. `mode` menerima `word`, `sentence` atau `paragraph`. `script` menerima `Hans` atau `Hant`. Untuk tujuan Mandarin, analisis tata bahasa berlaku pada hasil Mandarin dan diberi label demikian. Pilihan parsial menjadi `sourceText` baru. Posisi awalnya dalam draf tetap lokal. `context` kosong kecuali ada izin pengiriman konteks dan `allowExternalAI` bernilai benar. Identitas, peran, model, batas, harga, status verifikasi dan edisi HSK ditetapkan server.

**Contoh jawaban untuk kata yang ambigu.** Dua pilihan disajikan setara ketika konteks belum cukup. ID dan contoh merujuk data yang sudah ada. Status `needs_review` mengacu pada pemilihan makna.

```json
{
  "version": 1,
  "requestId": "4db9e97f-1ea2-460f-a770-0926db364b9c",
  "direction": "zh-id",
  "mode": "word",
  "sourceText": "粉丝",
  "translation": "soun atau penggemar",
  "sentences": [
    {"start":0,"end":2,"text":"粉丝","targetStart":0,"targetEnd":19,"translation":"soun atau penggemar","pinyin":"fěnsī"}
  ],
  "tokens": [
    {
      "start":0,"end":2,"text":"粉丝","kind":"word","important":true,
      "pinyin":"fěnsī","syllables":["fěn","sī"],"wordType":"Kata benda",
      "meanings":[
        {"id":"hsk79-1168","idText":"soun","selected":false},
        {"id":"hsk79-1169","idText":"penggemar","selected":false}
      ],
      "hskLevel":null,"hskVersion":null,
      "examples":[
        {"sense":"hsk79-1168","zh":"先把粉丝泡软，再放进汤里。","pinyin":"Xiān bǎ fěnsī pào ruǎn, zài fàng jìn tāng lǐ.","idText":"Rendam soun sampai lunak, lalu masukkan ke dalam sup."},
        {"sense":"hsk79-1169","zh":"粉丝们在剧院门口等她。","pinyin":"Fěnsīmen zài jùyuàn ménkǒu děng tā.","idText":"Para penggemar menunggunya di depan pintu gedung pertunjukan."}
      ],
      "sources":["hsk79-1168","hsk79-1169"],"verificationStatus":"needs_review"
    }
  ],
  "targetTokens":[],
  "grammar":[],
  "corrections":[],
  "abbreviations":[],
  "sources":[
    {"id":"hsk79-1168","type":"local","revision":"v35"},
    {"id":"hsk79-1169","type":"local","revision":"v35"}
  ],
  "verificationStatus":"needs_review",
  "usedAI":false,
  "aiUnits":0
}
```

**Validasi sisi server.** Semua kunci contoh di atas wajib ada pada jawaban sukses. Nilai di bawah berlaku juga untuk hasil lokal. Model hanya mengusulkan data bahasa melalui skema bagian dalam. Server membentuk amplop akhir, memeriksa sumber dan menentukan status. [JSON terstruktur Gemini](https://ai.google.dev/gemini-api/docs/structured-output) tetap memerlukan pemeriksaan makna.

| Bidang | Ketentuan |
|---|---|
| `sourceText`, `translation` dan `sentences[]` | String sumber harus identik. Terjemahan sukses terisi. Rentang `start/end` dan `targetStart/targetEnd` tiap kalimat berupa bilangan bulat. Urut, rapat, diawali 0, dan berakhir pada panjang teks masing-masing. Sertakan pemisah dan pergantian baris. Irisannya sama persis dengan `text/translation`. Pinyin kalimat merujuk sisi Mandarin. |
| `tokens[]`, `targetTokens[]` | Token sumber selalu menutup seluruh sumber, termasuk kata Indonesia untuk id-zh. Untuk id-zh, `targetTokens` juga menutup seluruh terjemahan Mandarin. Untuk zh-id, `targetTokens` kosong. Rentang positif, tanpa celah atau tumpang tindih, satu token dalam satu kalimat. Uji gabungan kembali terhadap teks asli. |
| `kind` dan isi | `word/idiom/abbreviation/number/space/punctuation/other/unknown`. `important` boolean. Untuk Mandarin yang dikenal, sertakan pinyin, suku kata selaras Hanzi, jenis kata, makna, contoh, sumber. Bedakan pinyin tampilan dengan penyelarasan per Hanzi, termasuk érhuà. Bagi pemisah atau informasi yang tak berlaku gunakan `null` untuk nilai tunggal dan `[]` untuk daftar. Teks tak dikenal tetap ada dan bertanda `needs_review`. |
| `meanings[]`, `examples[]` | ID makna unik dan terhubung dengan `sense` contoh. Paling banyak satu makna dipilih. Jika tak pasti, tanpa pilihan otomatis. Izinkan variasi bacaan dan kelas per makna melalui `pinyin` dan `wordType` opsional pada makna. Lengkapi dari kamus menurut ID. Jangan menerbitkan contoh yang dipaksakan. |
| `hskLevel` dan `hskVersion` | Pasangan string tingkat dan `2.0` atau `3.0` hanya dari pemetaan terverifikasi dengan bukti edisi. Jika tidak terbukti, keduanya `null`. Tampilkan asal daftar lama secara terpisah. Jangan membagi label gabungan 7–9 menjadi tingkat individual. |
| `sources`, `verificationStatus` | Daftar atas memiliki ID unik, jenis `local/verified/ai/rule` dan revisi. Rujukan token harus ada. Status jawaban dan token `verified/needs_review/ai_suggestion` berbeda dari status naskah di Firestore. Bila ada usulan AI yang dipakai, status keseluruhan tidak boleh verified. |
| `usedAI`, `aiUnits` | Boolean dan bilangan bulat 0 atau 1 per permintaan. Informasi kuota pribadi hanya lewat header yang tidak disimpan. |
| `abbreviations[]` | `{side,start,end,short,full,pinyin,idText,sources}`. Contoh 高铁 → 高速铁路. `short` persis sama dengan irisan. `side` bernilai `source` atau `target`. |

**Contoh bagian hasil pemeriksaan.** Pada sumber 我吃饭让后洗澡。, `side` mengacu pada teks Mandarin asli. Tampilan koreksi lengkap disusun dari operasi berikut. Untuk penyisipan di batas awal penggantian, jalankan penggantian lebih dahulu.

```json
{
  "grammar": [
    {
      "id":"sequence","side":"source","start":0,"end":8,
      "pattern":"A，然后 B","explanation":"然后 menghubungkan dua kegiatan yang berurutan.",
      "examples":[
        {"zh":"我吃饭，然后洗澡。","pinyin":"Wǒ chīfàn, ránhòu xǐzǎo.","idText":"Saya makan, lalu mandi."},
        {"zh":"她先洗手，然后吃饭。","pinyin":"Tā xiān xǐ shǒu, ránhòu chīfàn.","idText":"Dia mencuci tangan dahulu, lalu makan."}
      ]
    }
  ],
  "corrections": [
    {"side":"source","start":3,"end":5,"original":"让后","replacement":"然后","severity":"error","type":"spelling","reason":"Kata yang berarti lalu ditulis 然后 (ránhòu).","grammarId":"sequence"},
    {"side":"source","start":3,"end":3,"original":"","replacement":"，","severity":"suggestion","type":"punctuation","reason":"Koma memisahkan dua kegiatan agar lebih mudah dibaca.","grammarId":"sequence"}
  ]
}
```

`type` juga menerima `word_choice/word_order/grammar`. Hanya penyisipan boleh memiliki panjang nol. Validasi kecocokan `original`, keunikan posisi sisipan dan referensi pola. Tolak koreksi yang saling menimpa, referensi palsu dan keluaran terpotong. Tampilkan pratinjau revisi dengan pinyin serta terjemahan lengkap menggunakan bidang `preview` pada pola terkait bila revisi tak tercakup dalam contoh pertama. Simpan pinyin dan terjemahan sumber sebagai analisis tersendiri.

**Kesalahan.** Format gagal tanpa isi teks atau balasan mentah penyedia.

```json
{"version":1,"error":{"code":"AI_QUOTA","message":"Kuota AI hari ini habis. Kamus lokal tetap tersedia.","retryable":false}}
```

Gunakan 400 untuk JSON tidak valid, 401 sesi bermasalah, 403 izin, 409 permintaan ganda atau versi usang, 413 ukuran, 415 format, 422 analisis tidak tersedia tanpa izin AI, 429 kuota disertai `Retry-After`, 502 hasil penyedia tidak valid, 503 layanan belum siap dan 504 waktu habis. Jangan memulai ulang panggilan berbiaya tanpa persetujuan. Hasil lokal yang tersedia ditampilkan terpisah dari kegagalan terjemahan.

### 5 · Skema Firestore dan hak akses

**Prinsip.** Pertahankan berkas dasar versi Git sebagai sumber materi bawaan. Firestore hanya menyimpan perubahan terverifikasi dan tambahan baru beserta riwayatnya. Satu ID entri stabil per makna dan bacaan. Gunakan ID sumber jika tersedia, jika tidak buat ID acak di server. Jangan memakai masukan pengguna langsung sebagai jalur dokumen. Satu entri bisa merujuk beberapa baris sumber. Dilarang menggabungkan dua makna hanya karena Hanzi sama.

| Jalur | Data inti | Akses |
|---|---|---|
| `learners/{uid}/progress/{part}` · sudah ada | `items` string, `version=1`, `saved` waktu server. Bagian `exam/vocab/grammar/radical`. Data pribadi berada di dalam vocab melalui `learning_personal_v1`. | Klien Google dengan UID yang sama. Get, simpan, perbarui, hapus. Tanpa list. Jangan memperluas hak ini. |
| `dictionary/{entryId}` | `currentVersion, baseIds[], canonical, traditional[], readingKey, senseKey, status, updatedAt` | Hanya server. API publik memproyeksikan revisi verified tanpa identitas, naskah atau catatan internal. |
| `dictionary/{entryId}/versions/{revision}` | `parent, restoredFrom, payload, sources[], license, hskLevel, hskVersion, status, schemaVersion, createdAt`. Payload berisi kelas, makna, variasi, contoh tiga bahasa/tulisan, pasangan per makna, pola dan singkatan. | Buat sekali lewat transaksi moderasi. Revisi lama tetap ada. Akses riwayat oleh admin yang sah. |
| `submissions/{id}` | `ownerUid, kind, entryId, expectedVersion, suggestedFields, sources[], permission, consentAt, policyVersion, status, createdAt, updatedAt, expiresAt` | Pengguna melalui Worker hanya untuk usul milik sendiri. Admin membaca naskah yang diserahkan. Klien tidak bisa mengatur UID atau status. |
| `moderationEvents/{eventId}` | `submissionId, entryId, fromVersion, toVersion, action, actorRef, reasonCode, at` | Catatan audit internal, hanya ditambah server. Tanpa salinan percakapan. |
| `roles/{uid}` | `role, active, changedAt` | Pemeriksaan server untuk setiap tindakan admin. Penetapan peran hanya oleh pemilik melalui prosedur terpisah. Tidak ada endpoint menaikkan peran sendiri. |
| `dailyMetrics/{day}/counters/{shard}` | Jumlah per fitur, kategori kesalahan, permintaan, hit, latensi, token dan biaya perkiraan. | Server menulis angka agregat. Dashboard admin membaca ringkasan dengan ambang kelompok. Tanpa IP, identitas dan kueri. |

Semua koleksi usulan ditolak secara bawaan untuk SDK klien. Pertahankan aturan lama `items.size() <= 850000` dan batas pengaman 840.000 byte pada jalur pribadi. Uji peringatan penuh sebelum penyimpanan. Tawarkan ekspor, jangan menimpa profil. Hanya pertimbangkan migrasi bertahap dengan cadangan dan uji pemulihan bila kapasitas nyata menuntutnya. Jangan membuat koleksi kedua untuk kartu dan catatan saat ini.

**Indeks yang akan diuji.** Usulan menurut `status + updatedAt`, `ownerUid + updatedAt`, dan `entryId + status`. Temukan potensi duplikat lewat Hanzi baku, varian, bacaan dan makna. Kunci keunikan berbasis istilah hanya untuk data yang memang disetujui untuk dibagikan. Bebaskan muatan panjang dan contoh dari indeks yang tak diperlukan. Simpan waktu server. Untuk menghindari benturan, baca versi terkini dan ubah penunjuk hanya jika masih sesuai `expectedVersion`. Gunakan transaksi untuk menyimpan revisi, keputusan, penunjuk dan peristiwa bersama. Konflik menghasilkan 409 agar moderator meninjau ulang.

**Antrean.** Tindakan “Laporkan kesalahan”, “Usulkan koreksi” dan “Kontribusi kosakata” menyajikan pratinjau isian yang akan dibagikan. Draf disimpan lokal hanya atas permintaan. Setelah persetujuan khusus, kirim bidang yang dipilih, dengan status `pending`. Periksa izin sumber, variasi, duplikasi, konflik, pinyin, arti, kelas, keluwesan kalimat dan informasi pribadi. Bandingkan dengan kamus yang penggunaannya diizinkan. Untuk istilah industri, hapus nama orang, perusahaan, dokumen dan rincian rahasia. Tolak usulan tanpa hak publikasi. Admin berwenang menyetujui (`verified`) atau menolak (`rejected`). Pembaruan indeks dilakukan setelah persetujuan. Pemulihan membuat revisi baru dari versi lama, memutakhirkan versi data dan membatalkan cache terdampak. AI tidak melatih ulang model atau menerbitkan hasil sendiri.

**Operasi lanjutan.** Semua operasi pribadi menggunakan autentikasi terverifikasi. Token halaman dibatasi per filter dan pemilik. Tidak ada akses daftar terbuka.

| Metode dan jalur | Isi minimal | Hasil |
|---|---|---|
| `POST /v1/guest-session` | Bukti pembatasan penyalahgunaan | Tiket tamu singkat dan waktu kedaluwarsa. |
| `GET /v1/quota` | Tiket atau token | Sisa kuota, batas per bagian dan waktu reset dari server. |
| `GET /v1/entries/{id}` | ID publik | Data verified beserta versi, atau 404. Pencarian teks bebas tetap lokal. |
| `POST /v1/submissions` | `kind,entryId,expectedVersion,suggestedFields,sources,permission,policyVersion` | 201 dengan ID dan status. Abaikan klaim identitas dari formulir. |
| `GET /v1/me/submissions` dan `DELETE /v1/me/submissions/{id}` | Pemilik dari token | Daftar sendiri atau penarikan draf/usulan tertunda. |
| `GET /v1/admin/submissions` dan `GET /v1/admin/entries/{id}/versions` | Filter status dan kursor | Daftar terbatas sesuai peran. |
| `POST /v1/admin/submissions/{id}/decision` | `action,expectedVersion,reasonCode,reviewedFields` | Status dan revisi jika diterbitkan. |
| `POST /v1/admin/entries/{id}/rollback` | `expectedVersion,restoreVersion,reasonCode` | Revisi pengganti beserta versi yang dipulihkan. |
| `GET /v1/admin/metrics` | Rentang hari terbatas | Agregat tanpa riwayat individu. |
| `DELETE /v1/me/data` | Autentikasi ulang baru dan konfirmasi | Laporan per bagian. Hapus draf terkait dan kaitan identitas, lalu lakukan proses penghapusan lama sebelum menutup akun. Dapat dicoba ulang jika gagal sebagian. |

### 6 · Keamanan dan privasi

- **Tamu** dapat memakai kamus dan analisis dasar. Akses layanan eksternal tunduk pada kelayakan, persetujuan dan kuota. **Pengguna Google** dapat menyimpan, menyinkronkan dan mengusulkan. **Admin** mendapat akses moderasi setelah pengecekan server. Status admin tidak membuka catatan pribadi.
- Aplikasi memakai Firebase Web SDK modular 10.14.1. Untuk Worker gunakan pustaka JOSE yang mendukung Web Crypto dan impor sertifikat X.509, dengan pengujian di runtime Workers. Gunakan kunci publik tetap milik Google untuk `securetoken@system.gserviceaccount.com`, cache menurut `Cache-Control` dan lakukan satu penyegaran terbatas untuk `kid` baru. Tolak URL kunci dari token dan algoritme lain. Verifikasi tanda tangan RS256, `kid`, `iss=https://securetoken.google.com/{projectId}`, `aud=projectId`, `exp` belum berlalu, `iat` dan `auth_time` tidak di masa depan, `sub` UID tak kosong maksimum 128 karakter serta `firebase.sign_in_provider=google.com`. Pisahkan proyek uji dan produksi. Token kedaluwarsa, tak sah atau gagal diverifikasi berakhir 401 tanpa dialihkan ke tamu. Untuk operasi sensitif periksa pencabutan, akun dinonaktifkan dan waktu autentikasi ulang. Rujukan [verifikasi Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens) dan [dukungan Web Crypto Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
- Pakai [Firestore REST](https://firebase.google.com/docs/firestore/use-rest-api) dengan token pengguna untuk data pemilik. Akses server berakun layanan memakai OAuth singkat dan IAM minimum karena jalur ini melewati Security Rules. Pisahkan identitas baca publik dari penulis moderasi, batasi jalur dan operasi di server, jangan buat perantara Firestore generik. Periksa peran dari sumber server setiap keputusan. Jangan memberi akun layanan hak mengubah IAM atau menulis peran melalui API.
- Konfigurasi Firebase di peramban adalah identitas aplikasi publik. Simpan `GEMINI_API_KEY`, bahan penandatanganan tiket, kunci HMAC dan kredensial privat yang diperlukan hanya di Cloudflare Secrets. `GEMINI_MODEL`, `AI_ENABLED`, `FIREBASE_PROJECT_ID`, origin yang diizinkan serta batas penggunaan menjadi variabel per lingkungan. Jangan memasukkan rahasia ke repositori, log atau paket.
- HTTPS wajib. Daftarkan origin persis per lingkungan, tangani OPTIONS, `Vary: Origin`, metode dan header terbatas. Origin Pages berlaku untuk seluruh host, sehingga CORS tidak membuktikan identitas pemanggil. Batasi isi, waktu, jumlah elemen, kecepatan dan konkurensi. Gunakan `Cache-Control: private, no-store` untuk semua hasil pribadi. Jangan simpan masukan dalam URL, cache PWA, analitik, pelacakan galat, penyimpanan pengguna, prompt tertulis atau log permintaan. Hindari log badan dan token di setiap lapisan. Periksa retensi metadata penyedia.
- Perlakukan masukan, saran pengguna dan keluaran model sebagai teks tak tepercaya. Isolasi instruksi tetap dari data, nonaktifkan alat eksternal, akses URL dan penulisan basis data dari model. Tampilkan lewat simpul teks, sanitasi ekspor CSV terhadap rumus, jangan render HTML model.
- **Izin AI** terpisah dari **simpan pribadi** dan **kontribusi publik**. Tampilkan tujuan, penyedia, bagian terpilih, konteks pendamping, kuota, risiko dan tombol “Tetap gunakan kamus lokal”. Tidak ada persetujuan otomatis. Jangan mengirim dokumen internal atau data orang. Bersihkan memori, pilihan, pemutaran dan respons tertunda saat berganti akun.
- Untuk uji pertama gunakan data sintetis dan simulasi lokal. [Ketentuan Gemini API](https://ai.google.dev/gemini-api/terms) memuat pembatasan usia, tujuan, wilayah dan perlakuan data layanan gratis, termasuk potensi peninjauan manusia. Batasi uji penyedia eksternal pada pelatihan profesional dewasa yang memenuhi syarat. Tahan fitur eksternal jika audiens umum, usia, wilayah atau kebijakan data belum dapat dipastikan. Jangan mengaktifkan tagihan. Kemampuan lokal tetap tersedia.
- Sediakan penghapusan draf dari perangkat dan kontrol hapus profil dengan autentikasi ulang. Pratinjau kontribusi harus menjelaskan perbedaan menarik usul tertunda dengan merevisi entri publik anonim. Usul ditolak dibersihkan setelah masa retensi yang disepakati, usulan awal 30 hari. Seluruh tanggal kedaluwarsa diperiksa saat baca. Uji penghapusan data dan kegagalan parsial sebelum meluncurkan koleksi baru.

### 7 · Kuota dan kendali biaya

| Pengaturan awal | Keputusan |
|---|---|
| Tamu / akun Google | 10 / 50 panggilan AI per hari UTC. Tampilkan jam pemulihan lokal. Admin memakai kuota akun untuk analisis. Kamus lokal dan kartu tidak memotong kuota. |
| Teks | Maksimum 1.500 titik kode per permintaan termasuk konteks. Layar menunjukkan jumlah bagian dan panggilan tersisa sebelum proses cerita dimulai. |
| Batas global | Sakelar AI mati dan plafon awal 0 untuk penggunaan eksternal. Untuk uji penyedia setelah kelayakan dipastikan, tetapkan batas harian permintaan, token masukan, token keluaran dan biaya di bawah kuota gratis yang benar-benar tersedia. Jika salah satu batas atau harga belum jelas, tetap gunakan simulasi. |
| Model | Pilih satu model ringan melalui `GEMINI_MODEL` setelah uji mutu. Tanpa eskalasi otomatis ke model mahal. Batasi keluaran per mode. Gunakan ID sumber untuk memperkecil JSON dan perluas di server. |
| Kegagalan | Hentikan saat batas tercapai. Hasil kamus dan latihan lokal tetap aktif. Jangan mengganti hasil gagal dengan terjemahan karangan. |

1. Batasi ledakan permintaan sejak awal di edge. Terapkan tiket tamu bertanda tangan, batas jaringan sementara dan tantangan bila perlu. Gunakan pengenal harian HMAC untuk kuota, dengan kunci terpisah, tanpa IP mentah tersimpan. Kuota tamu merupakan batas sesi yang disertai pengendalian penyalahgunaan. Pergantian perangkat tidak menjamin identitas yang sama. Lindungi kuota akun dengan UID terverifikasi.
2. Satu Durable Object SQLite per lingkungan dan hari UTC memeriksa batas subjek, reservasi token, ID permintaan dan anggaran global **bersama-sama** dalam [transaksi atomik](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/). Sebelum jaringan, simpan reservasi terburuk, termasuk instruksi, contoh, konteks dan batas keluaran. Jangan menyimpan teks atau hash teks. Tolak ID ganda, termasuk ketika dua tab berlomba. Operasi jaringan di luar transaksi. Saat penghitung tidak tersedia, blokir panggilan eksternal.
3. Hitung satu unit begitu permintaan diteruskan. Kembalikan reservasi hanya jika pasti belum terkirim. Rekonsiliasi token aktual tepat sekali. Bila status pengiriman tidak pasti, pertahankan batas konservatif. Bersihkan pengenal sementara setelah jendela penghitungan dan rekonsiliasi. Gunakan penghitung baru saat tanggal berubah, selesaikan tagihan tertunda di objek asal.
4. Cache bersama hanya untuk data kamus publik verified, menggunakan ID entri dan versi, versi data, model, prompt, skema, bahasa, aksara dan mode. Jangan menyimpan teks terjemahan, potongan, hasil pribadi atau sidik jarinya dalam cache bersama. Batalkan versi usang setelah koreksi. Pisahkan rasio keberhasilan kamus, hit cache, panggilan penyedia, durasi dan estimasi biaya.
5. Dashboard menghitung pengguna aktif secara agregat melalui hitungan unik harian sementara, tanpa profil yang bisa dibaca admin. Laporkan kategori tata bahasa, jumlah verified, usulan, duplikat, antrean dan waktu respons. Daftar kata yang sering diminta hanya dari usul istilah yang disetujui untuk dibagikan dan lolos penyaringan. Jangan mengumpulkan teks pencarian yang gagal. Sembunyikan kelompok kecil, usulan awal kurang dari 10 kontributor berbeda.

### 8 · Urutan kerja dan bukti penerimaan

| Fase | Keluaran yang dapat diuji | Syarat melanjutkan |
|---|---|---|
| 0 · saat ini | Audit, rancangan, kontrak, rencana dan batasan | Persetujuan pemilik untuk memulai Fase 1 di cabang uji |
| 1A · lokal | Kasus uji terkunci, pemisah rentang, pinyin, integrasi kartu, tab dan seleksi pada dua halaman | Input dapat dirangkai ulang sempurna. Semua tes lama lulus, tanpa panggilan eksternal. |
| 1B · layanan uji | Worker terpisah, verifikasi, tiket tamu, kuota, pengujian kegagalan dan JSON dengan penyedia simulasi | Semua uji akses, privasi, konkurensi dan biaya lulus. Konfigurasi eksternal dan kelayakan audiens dikonfirmasi sebelum koneksi Gemini. |
| 1C · MVP lengkap | Tiga mode dua arah, cerita bersambung, pemeriksaan tata bahasa, audio dan antarmuka HP/laptop | Evaluasi nyata dengan input sintetis, peninjauan bahasa, pengujian regresi dan laporan sebelum keputusan produksi. Simulasi saja belum membuktikan mutu model. |
| 2 · kontribusi dan latihan | Antrean, moderasi, versi, pemulihan, integrasi dengan profil, kartu dan permainan yang telah ada | Dua akun terisolasi, perubahan bersamaan aman, penghapusan dan pemulihan terbukti. |
| 3 · mutu | Dashboard agregat, evaluasi biaya dan kecepatan, R2 bila disetujui | Verifikasi privasi dan batas biaya. Ulangi pengujian setelah setiap pergantian model. |

Latihan Fase 2 memakai jadwal lokal yang sudah ada. Dahulukan kartu jatuh tempo dan kesalahan berulang, lalu kata baru. Sediakan tebak arti, tebak Hanzi dan susun kalimat dari materi yang ditinjau. Tautkan entri lewat ID dan makna pilihan. Jangan menambahkan hasil AI ke bank soal bersama atau mengubah bobot hafalan tanpa tindakan pengguna. Gunakan catatan serta ekspor pribadi yang ada.

#### Matriks uji wajib sebelum produksi

- **Bahasa** — Minimal 100 kata dan 20 kalimat per putaran. Gunakan pula istilah majemuk di atas, 成语 seperti 半途而废, pasangan 东西 dan 结果, polifoni, kalimat benar, salah eja dan urutan. Bandingkan 粉丝 dengan soun dan penggemar secara dua arah. Uji “Saya penggemar beratnya” dan “Rendam soun sampai lunak”. Tolak pertukaran arti. Periksa pengajar untuk sampel meragukan dan catat keputusan per kasus.
- **Rentang** — Uji teks tradisional, angka, nama, emoji, spasi berulang, CRLF, aksen gabungan, kata terulang, teks campuran serta cerita >1.500 karakter. Uji batas 1.499, 1.500 dan 1.501. Wajib nol karakter hilang, duplikat atau berpindah. Tidak ada tingkat HSK hasil tebakan.
- **Sesi** — Tamu, dua akun Google dan admin, token salah tanda tangan, salah proyek, kedaluwarsa, waktu mendatang, pencabutan dan rotasi kunci. Tes negatif akses lintas pengguna, perubahan peran, pembaruan status dan penghapusan. Jalankan emulator Rules dahulu dan proyek uji terisolasi kemudian. Uji ekspor, penghapusan saat salah satu langkah gagal, sinkronisasi luring dan masuk ulang dua perangkat.
- **Kuota** — Kirim permintaan bersamaan pada sisa satu dan ID duplikat. Harus ada maksimum satu pengiriman yang sah. Uji hit cache, reset UTC, kegagalan objek penghitung, penghentian global, waktu habis, hasil terpotong dan kehabisan kuota di tengah cerita. Periksa nihil panggilan tanpa izin dan nihil bocoran teks penanda sintetis melalui cache, URL, log atau basis data publik.
- **Layar dan pemulihan** — Uji 360, 390, 768 dan 1.366 piksel, keyboard, audio tanpa suara Mandarin, PWA lama setelah pembaruan serta keadaan pesawat. Catat hasil emulator terpisah dari iPhone, Android dan laptop fisik. Kedua HTML identik. Ulangi validasi konten, 23 paket, grammar, radikal, permainan dan profil lama.
- **Rilis** — Sediakan ringkasan kegagalan yang tersisa, sampel hasil, biaya, daftar konfigurasi dan cara memulihkan. Hentikan publikasi bila ada kebocoran, perubahan tanpa izin, kerusakan data, kuota terlampaui atau materi lama hilang. Tunggu keputusan produksi tersendiri.

### 9 · Panduan penerapan untuk pemilik

1. Buka cabang rancangan di GitHub. Baca ringkasan progres dan putuskan apakah Fase 1 boleh dimulai. Situs aktif tetap di `main`.
2. Setelah disetujui, buat cabang uji dari versi terbaru dengan tiga dokumen ini. Bandingkan berkas dengan versi aktif. Simpan versi awal dan data cadangan sebelum mengubah aplikasi.
3. Jalankan pemeriksaan lokal dan simulator Firebase. Konfirmasi tampilan, arti, bacaan dan fungsi akun menggunakan data contoh. Jangan menguji hapus akun pada akun sungguhan.
4. Siapkan Worker khusus uji dengan direktori API saja, objek kuota dan origin uji yang dibatasi. Sambungkan hanya ke akun serta data uji. Periksa nama proyek, domain login yang diizinkan, pengaturan Google dan aturan Firestore. Pastikan berkas audio tetap diputar dari Pages.
5. Periksa kelayakan penyedia, usia peserta, wilayah, privasi dan kuota gratis. Jika layak, masukkan rahasia melalui pengaturan rahasia Worker uji. Jangan mengirim kunci di chat. Aktifkan batas global dahulu. Uji teks buatan, lalu tinjau hasil dan laporan. Tetap matikan panggilan eksternal jika belum layak.
6. Hanya setelah persetujuan produksi, siapkan versi cadangan, terapkan layanan dengan AI masih mati, uji kesehatan layanan dan jalankan penerbitan GitHub yang disetujui. Periksa kedua halaman, data kamus, login dan rekaman. Aktifkan bertahap jika semua syarat terpenuhi.
7. Jika bermasalah, matikan AI, pulihkan versi Worker sebelumnya, batalkan perubahan situs melalui commit pemulihan dan tingkatkan versi cache PWA. Gunakan revisi pemulihan untuk kamus. Pertahankan data belajar, akun dan domain.
