# Progres Tsingshan Mandarin

**Tahap 0 telah disiapkan. Fase 1 menunggu persetujuan pemilik.** Tiga dokumen ini berada di cabang `rencana/kamus-ai-tahap-0-e1298fd`. Rancangan, contoh JSON dan rencana pengujian terdapat di [PROJECT_SPEC.md](PROJECT_SPEC.md). Tidak ada perubahan perilaku situs dari cabang ini.

## 1 · Situs yang sudah tersedia

- GitHub Pages menggunakan `main`. Cadangan terverifikasi `backup/sebelum-audit-bahasa-21198d5`. Rilis kosakata `b7b5869` dan penyempurnaan kelas kata `e1298fdb44de2cfead5000ebad24c7cc33496b9e` berasal dari pekerjaan kamus yang disetujui sebelumnya.
- Kedua rilis lolos Content Integrity dan pages build and deployment. Sesudah rilis terakhir, isi halaman utama dan 13 berkas yang berubah cocok byte demi byte dengan salinan uji. Pemeriksaan ini tidak menguji seluruh perilaku peramban atau cache yang sudah terpasang di ponsel.
- Terdapat 5.001 baris HSK 1–6, 5.600 baris gabungan HSK 7–9 dan 32 pelengkap di luar hitungan HSK. Indeks memuat 8.921 bentuk Hanzi unik setelah penggabungan. Beberapa bentuk memiliki bacaan, makna dan ID terpisah.
- Semua 10.601 baris sumber mempunyai contoh Mandarin, pinyin, terjemahan dan hubungan kata atau frasa. Ada 3.813 baris berubah dari cadangan. Ekspor memuat 26.888 penggunaan. Sebanyak 6.973 baris memiliki sinonim, 2.983 memiliki antonim dan 2.761 memiliki frasa atau kolokasi saja. Lihat [laporan kamus](STATUS_AUDIT_KOSAKATA.md). Kelengkapan kolom belum menjamin keakuratan setiap makna. Data tingkat lanjut masih ditandai untuk tinjauan bahasa.
- Pencarian Hanzi sederhana dan tradisional, pinyin, arti Indonesia, panel detail, radikal, tulisan tangan, audio perangkat, salin, materi grammar, simulasi, kartu, permainan, profil dan sinkronisasi sudah memiliki implementasi. `personal.js` memiliki empat penilaian, pengulangan pendek 1 atau 10 menit, interval awal 1 dan 6 hari, maksimum 365 hari, statistik, folder, favorit, catatan dan CSV.

## 2 · Hasil pengujian dan keterbatasan

| Pemeriksaan | Hasil yang diamati |
|---|---|
| `scripts/validate_v10.py`, `node --check service-worker.js` dan perbandingan kedua HTML | Lulus. Kedua HTML identik, referensi lokal dan manifes lolos. Pemeriksaan lama hanya menghitung subset paket. |
| `test_dictionary.js`, `test_detail.js`, `audit_usage_coverage.js` | Lulus untuk sumber, indeks, konteks, hubungan dan presentasi kartu. Seluruh 5.600 contoh utama tingkat lanjut berbeda. |
| `test_grammar.js` dan `test_target.js` | 108 bab, 150 pola, 334 contoh. Pengujian khusus mencakup 23 paket ujian beserta jam, jenis, hasil, audio rujukan dan pemulihan. |
| `test_training.js`, `test_personal.js`, `test_sync.js` dan `test_profiles_and_matching.js` | Lulus dalam simulasi. Termasuk 16 mode, 9 arah kartu, pemisahan profil, dua perangkat simulasi, antrean simpan dan kegagalan sebagian. |
| Pemeriksaan tambahan terhadap versi v35 | 20 kata berbeda per kelompok HSK 1, 2, 3, 4, 5, 6 dan 7–9. Seluruh 140 kata berada di hasil pertama dengan ID yang sesuai dan contoh tiga unsur. Pemilihan merata menurut urutan tiap daftar. |
| Uji batas fungsi `segment` saat ini | Pada 25 teks uji, 0 mengembalikan rentang dan 0 dapat dirangkai ulang persis dari daftar kata. Fungsi ini memilih paling banyak 60 lema unik, melompati pemisah dan dapat menghasilkan kata tumpang tindih. Tetap gunakan untuk saran pencarian. |
| Kesenjangan isi | 植物学家, 植物学, 环保, 高铁, 交管, 环境保护, 交通管理 dan 高速铁路 belum ada sebagai lema utuh. 粉丝 memiliki data soun dan penggemar pada dua ID berbeda. Penentuan konteks otomatis belum tersedia. |

**Korpus pemeriksaan fungsi lama.** Panggil `index.segment(text)` setelah indeks diisi. Bandingkan gabungan hasil Hanzi dengan teks asal dan periksa ketersediaan start/end. Uji ini menilai fungsi saran yang sudah ada. Belum ada skor penerjemahan atau koreksi AI.

```text
他是植物学家。
环保很重要。
我们坐高铁去上海。
交管部门发布了通知。
她是我的粉丝。
这碗粉丝很好吃。
我在银行工作。
这样做行吗？
这个包很重。
请重新说一遍。
他跑得很快。
我得走了。
他得了第一名。
她认真地听。
地上有水。
我了解她。
我吃饭让后洗澡。
我吃饭，然后洗澡。
他做事总是半途而废。
我愛學中文。
货，货！
🌏我爱你。\r\n你呢？
Saya penggemar beratnya.
Di mana stasiun kereta cepat?
我们上了高铁。\n她是植物学家。
```

Dalam dua baris di atas, ganti `\r` dan `\n` dengan karakter kendali terkait. Uji produksi kelak perlu mencakup cerita panjang, penilaian bahasa kedua arah, ponsel fisik dan perangkat tanpa suara Mandarin.

## 3 · Konfigurasi yang diperiksa

- **Firebase.** `config/firebase-config.js` menunjuk proyek `tsingshan-mandarin`. `firebase.json` menunjuk `firestore.rules`. Aturan repositori membatasi akses ke empat bagian progres milik pengguna Google. Tidak ada izin daftar atau koleksi moderasi di sana. `sync.js` memasukkan data pribadi ke transaksi vocab. Filter ID penguasaan lama hanya menerima HSK 1–6. Saat menghubungkan entri baru, pakai mekanisme kartu pribadi dan uji sinkronisasi tanpa mengganti ID lama. Aturan yang benar-benar terpasang, domain Google dan sesi akun nyata belum diverifikasi di konsol.
- **Cloudflare.** Pemicu Worker `eternaltshingshangroup` mengikuti `main`. Saat diperiksa, konfigurasi layanan tidak menunjukkan binding penyimpanan dan pratinjau subdomain tidak aktif. Pembuatan otomatis untuk `e1298fd` gagal saat mengunggah `audio/H21329.mp3` sebesar 35,2 MiB. Ada lima rekaman di atas 25 MiB, yaitu H21329, H21330, H21331, H21332 dan H21334. Rekaman tetap utuh di Pages. Solusi usulan adalah menguji Worker khusus API melalui direktori tersendiri. Tidak ada perubahan pada akun, DNS atau pemicu produksi.
- **Privasi.** Kamus lama menyimpan paling banyak 10 pencarian pendek per profil lokal. Jangan melewatkan draf penerjemahan ke fungsi tersebut. Fungsi suara lama dapat meneruskan permintaan ke suara bawaan bila tidak ditemukan suara yang cocok. Untuk penerjemah, wajib berhenti dengan pemberitahuan saat suara Mandarin tidak tersedia.
- **Belum dijalankan.** Pembuatan Worker uji, akses Gemini, token nyata, emulator Security Rules, pengujian biaya/kuota, dashboard, moderasi dan pengujian antarmuka penerjemah. Tidak ada kunci atau data pengguna yang diperlukan untuk meninjau dokumen ini.

## 4 · Langkah kerja berikut

1. Minta persetujuan pemilik untuk Fase 1 terbatas pada cabang uji. Pertahankan penagihan nonaktif.
2. Setelah disetujui, pastikan dasar GitHub masih terbaru, lalu mulai dengan pengujian rentang dan kamus lokal. Jangan mengubah fitur lama sebelum ada pemeriksaan regresi.
3. Kerjakan bagian layanan secara terisolasi, uji dengan penyedia simulasi dan verifikasi syarat akses eksternal. Jangan meminta kunci melalui percakapan.
4. Perbarui dokumen ini pada akhir perubahan dengan versi, pemeriksaan yang benar-benar dijalankan, masalah terbuka dan keputusan. Penerapan produksi memerlukan persetujuan tersendiri.
