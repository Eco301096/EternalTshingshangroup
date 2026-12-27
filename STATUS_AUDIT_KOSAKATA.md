# Cakupan kamus Tsingshan Mandarin

| Daftar awal | Entri | Dengan contoh | Dengan kolokasi | Contoh sinonim | Contoh antonim |
|---|---:|---:|---:|---:|---:|
| HSK 1 | 150 | 150 | 150 | 69 | 28 |
| HSK 2 | 151 | 151 | 151 | 90 | 47 |
| HSK 3 | 300 | 300 | 300 | 172 | 88 |
| HSK 4 | 600 | 600 | 600 | 397 | 193 |
| HSK 5 | 1.300 | 1.300 | 1.300 | 577 | 349 |
| HSK 6 | 2.500 | 2.500 | 2.500 | 1.212 | 644 |
| Total | 5.001 | 5.001 | 5.001 | 2.517 | 1.349 |

Pengujian struktur mencakup seluruh 5.001 entri. Dibandingkan dengan versi a075ab3, 601 arti utama dan 43 entri pinyin berubah, termasuk perluasan makna. Revisi makna, contoh, kelas atau relasi menyentuh 2.290 bentuk Hanzi. Angka ini tidak menghitung kesalahan terjemahan murni. Ada 6.368 contoh penggunaan dan 9.189 contoh hubungan untuk 4.995 bentuk unik. CSV contoh mencakup 15.592 baris karena beberapa kata muncul di dua level.

Lihat data/antrian-audit-kosakata.csv untuk cakupan setiap baris. Bidang yang terisi belum menjamin bahwa semua makna, nada, terjemahan, ragam, relasi dan kelas telah diverifikasi. Masih ada 2.484 entri tanpa contoh sinonim dan 3.652 tanpa contoh antonim. Tidak semua kata memiliki pasangan yang sesuai. Contoh per makna dan definisi Mandarin belum lengkap.

## Daftar lanjutan

Daftar pengguna hsk-7-9-vocabulary-list.pdf, 80 halaman, menggabungkan tingkat 7–9 dalam standar HSK 3.0. Daftar awal 1–6 tetap mengikuti pengelompokan berkas V4. Kamus menyimpan nomor, tingkat, bacaan dan halaman dari setiap baris. Mode HSK 7–9 mencakup 5.600 entri dalam 5.585 bentuk, termasuk 15 bentuk berulang. Sebanyak 1.688 bentuk juga ada di daftar awal. Penggabungan mempertahankan ID lama dan tidak menghapus riwayat.

Kamus mencakup 8.921 bentuk unik setelah penambahan 32 entri pelengkap, tiga di antaranya juga ada di kelompok lanjut. Terjemahan pertama dan kelas kata tersedia untuk semua baris lanjutan. Sebagian arti bersumber dari padanan daftar awal dan perlu dicocokkan lagi dengan penggunaan tingkat lanjut. Semua 5.600 baris lanjutan masih berstatus perlu tinjauan bahasa. Hasil yang hanya ada di daftar lanjutan berjumlah 3.894. Sebanyak 105 baris memiliki contoh khusus tingkat lanjut, termasuk seluruh pasangan dengan Hanzi berulang. Setelah menyertakan contoh dari daftar awal dan pelengkap, 3.839 bentuk tingkat lanjut masih belum memiliki contoh kalimat. Berkas data/kosakata_hsk7_9.csv membedakan contoh khusus dan materi lintas tingkat. Kartu hafalan menandai 3.894 bentuk yang hanya ada di tingkat lanjut sebagai arti sementara. Soal otomatis mengabaikan entri itu. Soal pada kata lintas tingkat menggunakan materi yang sudah ada di daftar awal atau materi pelengkap.

## Perubahan dan sumber

- Data aktif untuk kartu lama berasal dari data/vocabulary-data.js dan data/vocabulary-usage-complete.js. Berkas tambahan lama disimpan sebagai arsip. data/advanced.json menyimpan data lanjutan serta pelengkap. assets/js/search.js menyatukan referensi dengan ID lama. Kamus tidak menyalin basis data Hanzii.
- Pinyin ditinjau dengan bantuan pypinyin, bentuk tradisional dengan OpenCC. Konversi otomatis masih dapat keliru pada bentuk bermakna ganda. Koreksi mencakup 任性 menjadi rènxìng dan 削 pada contoh mengupas apel menjadi xiāo.
- data/characters.json memuat data karakter turunan dari Unihan dan data dekomposisi Make Me a Hanzi. data/strokes.json berisi pasangan koordinat awal dan akhir goresan untuk pencocokan tulisan tangan. Rincian lisensi ada pada assets/vendor/NOTICE.md.
- Sumber dipertahankan secara terpisah dari informasi pengguna. Pastikan hak publikasi komersial dokumen sumber sebelum distribusi komersial.
