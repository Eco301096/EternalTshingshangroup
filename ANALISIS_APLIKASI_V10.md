# Analisis Aplikasi V10

## Ruang lingkup

Audit dilakukan dengan prinsip perubahan minimal: mempertahankan data ujian dan fitur yang sudah berjalan, lalu memperbaiki hanya interaksi susun kalimat dan isu teknis yang nyata.

## Temuan dan tindakan

| Area | Temuan | Tindakan V10 | Dampak |
|---|---|---|---|
| Writing / susun kalimat | Peserta harus mengetik kalimat lengkap walaupun sumber soal hanya meminta mengurutkan potongan | 138 soal diubah ke sentence builder berbasis tombol Hanzi | Lebih mirip pola latihan ujian dan jauh lebih nyaman di HP |
| Writing manual | Ada soal pinyin→Hanzi dan jawaban terbuka yang memang harus ditulis | Tetap memakai input manual | Format soal asli tidak berubah |
| Jawaban sebagian | Sentence builder tidak boleh dianggap selesai sebelum semua potongan dipilih | `isAnswered()` mensyaratkan semua token tersusun | Navigasi/status progres lebih akurat |
| Kunci latihan | Kunci tidak seharusnya muncul otomatis saat pengguna masih mencoba susunan | Feedback susun kalimat dipisahkan dari tombol lihat kunci | Proses belajar tidak terlalu mudah membocorkan jawaban |
| Simulasi | Kunci harus tersembunyi saat ujian berlangsung | Tombol periksa/kunci hanya tersedia pada mode practice | Simulasi lebih realistis |
| Mobile question navigator | Grid puluhan nomor memakan banyak tinggi layar | Pada HP diubah menjadi horizontal scroll | Area soal menjadi prioritas |
| Matching game | Setelah timer habis card masih bisa menerima interaksi | Tambah status `finished`, disable interaksi dan bonus waktu tidak negatif | State permainan konsisten |
| Pencarian kosakata | ArrowLeft/ArrowRight dapat memindahkan kartu saat pengguna mengedit field | Shortcut diabaikan pada input/textarea/select/button/link | Pencarian mobile/desktop tidak terganggu |
| CSS | `--slate-50` dan `--slate-800` pernah digunakan tanpa definisi | Variable dilengkapi | Styling lebih deterministik |
| Overflow | Hanzi/teks panjang berpotensi mendorong card melewati viewport | `min-width:0`, `overflow-wrap`, media max-width | Lebih aman pada layar sempit |
| Cache PWA | PWA yang terpasang dapat terus membawa kode versi lama sampai SW berganti | Version cache dinaikkan ke V10 | Update deployment lebih konsisten |

## Distribusi writing yang diverifikasi

| Level paket saat ini | Susun Hanzi | Ketik Hanzi | Manual review |
|---|---:|---:|---:|
| HSK3 | 30 | 30 | 0 |
| HSK4 | 60 | 0 | 30 |
| HSK5 | 48 | 0 | 12 |
| **Total** | **138** | **30** | **42** |

Semua 138 soal susun kalimat dapat direkonstruksi menjadi minimal satu jawaban resmi hanya dengan mengurutkan token dari `passage`. Tidak ada token atau jawaban baru yang dibuat.

## Catatan pengujian perangkat

Validasi struktur, dataset, hash, referensi media, CSS, dan syntax JavaScript dilakukan otomatis. Lingkungan build tidak dapat melakukan navigasi browser lokal end-to-end karena pembatasan sandbox, sehingga smoke test terakhir tetap harus dilakukan pada GitHub Pages menggunakan Android, iPhone/iPad, dan satu browser desktop sebelum dipakai massal.

Target smoke test: instal PWA, resume jawaban, audio listening, sentence builder, typed writing, simulasi selesai, bank kesalahan, pencarian kosakata, quiz, matching, grammar, rotasi portrait/landscape, dan update service worker.
