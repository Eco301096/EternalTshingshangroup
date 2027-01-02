# Mencoba Penerjemah Tsingshan di Mac

Versi ini berjalan di Mac pengujian. Situs yang biasa dipakai peserta tetap memakai versi lama. Cabang `uji/penerjemah-fase-1-d80eb54` memuat kode sumber. Jangan mengganti `main` dengan isi cabang ini. Pengaturan akun di sini khusus untuk simulasi.

## Mulai di Mac yang sudah disiapkan

1. Buka [Penerjemah lokal](http://127.0.0.1:8788/#translate) dari Mac ini. Jika halaman belum bisa dibuka, buka Finder, pilih folder proyek di Desktop, lalu klik dua kali **Buka_Penerjemah_Uji.command** di sebelah folder **FASE1-UJI**. Biarkan jendelanya terbuka selama mencoba. Untuk menjalankannya dari Terminal, masuk ke folder **FASE1-UJI** dan ketik `node preview/start.cjs`.
2. Pilih **Kata** dan ketik **植物学家**. Tekan **Terjemahkan** lalu ketuk kata yang digarisbawahi untuk membaca arti, komponen dan contoh. Coba juga **环保**, **高铁** atau **交管**. Profil uji hanya untuk data fiktif.
3. Pilih **Kalimat** dan tekan **Cek tata bahasa**. Perhatikan perbedaan antara mengganti 让后 menjadi 然后 dan menambahkan koma. Pilih satu saran atau terapkan semua. Coba kalimat yang sudah benar, misalnya **我昨天去学校了。**
4. Pilih **Paragraf** dan tekan **粉丝**. Buka kedua kalimat. Pada tab **Kosakata**, arti 粉丝 berubah sesuai konteks penggemar atau makanan. Coba tandai sebagian teks lalu pilih **Terjemahkan pilihan**. Gunakan tombol panah untuk menukar bahasa. **Pulihkan draf** mengembalikan teks sebelumnya.
5. Coba **今天上午，小林和同事一起去食堂吃早饭。** Jika kalimat belum tercantum di kamus, tekan **Model di Mac**. Model perlu waktu beberapa detik. Buka tab **Tata Bahasa** dan coba **我穿帽子。** lalu tekan **Periksa dengan model di Mac**. Model hanya memberikan pendapat tambahan. Teks asli berubah jika Anda menerapkan saran.
6. Untuk mencoba kartu, buka **Profil** dan pilih **Masuk akun simulasi**. Kembali ke **Penerjemah**, buka kata, lalu pilih **Simpan**, **Favorit** atau **Kartu hafalan**. Untuk kata yang punya beberapa arti, pastikan makna yang dipilih sesuai. Periksa hasilnya di **Catatan**. Gunakan akun fiktif dan jangan memasukkan data pribadi. Akun simulator dapat hilang ketika layanan ditutup.
7. Untuk mengosongkan draf, gunakan tombol silang di dalam kolom teks. Untuk mengakhiri layanan yang dijalankan dari jendela peluncur, tekan **Control+C** di jendela itu. Akun dan materi kelas yang aktif tidak berubah.

## Batas versi pengujian

- Pada mode lokal, kamus dan contoh pelajaran diperiksa dahulu. Model bekerja pada bagian yang belum dikenal setelah tombol dipilih. Hasil mesin perlu dibaca ulang terutama untuk nama, hubungan keluarga, angka, waktu dan gaya bahasa. Nama yang ambigu, pengucapan baru dan arti kontekstual bisa salah. Entri yang belum diketahui bisa tetap tanpa arti. Level yang hanya berasal dari daftar lama tidak diubah menjadi klaim edisi HSK.
- Pemeriksaan awal memakai pola terbatas. Permintaan ulasan tambahan ke model di Mac dapat memuat paling banyak 160 karakter Mandarin. Model dapat mengusulkan perubahan kata. Hanya perubahan yang cocok dengan konteks yang didukung dan memiliki penjelasan lokal yang ditampilkan. Saran selalu dapat diabaikan. Tidak adanya saran belum menjamin kalimat benar.
- Satu analisis dapat mencakup 30.000 karakter. Bagian yang belum dikenal diproses bertahap, maksimal 230 karakter baru per bagian dengan konteks sebelumnya hingga 200 karakter. Teks tidak dikirim otomatis ke penyedia luar. Konteks dibatasi pada seleksi. Proses yang terputus dapat dilanjutkan dari hasil parsial dalam tab yang sama. Muat ulang akan menghapus draf.
- Kamus bisa dipakai luring setelah berkas pertamanya termuat. Model di Mac memerlukan layanan lokal yang sedang berjalan. Model bawaan peramban bersifat opsional dan dapat meminta unduhan bahasa. Gunakan suara Mandarin yang terpasang. Bila hanya ada suara jaringan, aplikasi meminta konfirmasi.
- Tidak ada kunci Gemini dalam aplikasi. Penggunaan AI eksternal dibatasi nol. Kuota 10 permintaan tamu dan 50 per akun per hari UTC, batas teks 1.500 karakter termasuk konteks, serta batas global diuji menggunakan penyedia simulasi. Kuota tersebut berlaku untuk jalur AI eksternal. Model di Mac memakai satu proses lokal tanpa biaya API.

## Menjalankan dari salinan baru

Langkah ini hanya diperlukan bila memindahkan proyek. Gunakan Node 24, Java 21, Chrome dan perintah berikut dari folder utama salinan uji. Komponen yang diunduh saat pemasangan terpisah dari kode GitHub.

1. Pasang komponen pengujian dengan `npm ci --prefix worker` dan `npm ci --prefix preview`. Untuk pengujian peramban, pasang Playwright dengan `npm install --prefix preview --no-save --package-lock=false playwright@1.62.1`. Peluncur di Mac yang sudah disiapkan menemukan komponen di folder pendamping secara otomatis.
2. Pasang simulator Firestore satu kali dengan `preview/node_modules/.bin/firebase setup:emulators:firestore`. Gunakan Java 21 melalui `JAVA_HOME`. Hanya proyek fiktif `demo-tsingshan-uji` yang dipakai. Antarmuka dan API mendengarkan di alamat lokal 127.0.0.1 pada port 8788 dan 8787, serta Auth dan Firestore pada 9099 dan 8089. Tutup layanan lain yang memakai port tersebut sebelum memulai.
3. Model lokal opsional memerlukan Mac Apple Silicon dan Python 3.12 dengan `mlx-lm==0.32.2`. Gunakan berkas [Qwen3 4B Instruct MLX, revisi pengujian](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit/tree/50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b). Atur `UJI_MODEL` ke folder model dan `UJI_PYTHON` ke program Python di lingkungan tersebut. Aplikasi memeriksa sidik berkas bobot sebelum memuat model di port 8791. Berkas bobot tidak ikut di GitHub.
4. Jalankan `node preview/start.cjs`, lalu buka halaman lokal pada langkah pertama. Tanpa komponen tambahan, kamus tamu tetap tersedia. Gunakan `node preview/browser.cjs` dan `node preview/rules.cjs` di jendela lain untuk uji simulasi. Uji mesin opsional dijalankan dengan `node preview/model-test.cjs`.
5. Untuk menguji API, jalankan `npm test --prefix worker` dan `node worker/tests/smoke.mjs 8787`. Untuk memeriksa perilaku Worker tanpa menerbitkan, jalankan `npm run check --prefix worker`. Jangan mengunggah direktori induk proyek sebagai Worker. File audio dan PDF tetap menjadi bagian situs belajar.

## Sebelum mempertimbangkan rilis publik

1. Pertahankan cadangan serta versi produksi. Tinjau hasil uji dengan pengajar. Coba perangkat Android dan iPhone fisik, suara Mandarin, pembaca layar dan pembaruan aplikasi yang sudah terpasang.
2. Siapkan Firebase pengujian terpisah apabila login Google sungguhan akan diuji. Gunakan domain uji, akun percobaan dan aturan akses pemilik. Pastikan konfigurasi akun simulasi dan data uji tidak pernah dipakai pada situs umum. Uji penolakan token yang dicabut, keluar dan penghapusan data dengan akun uji.
3. Untuk layanan di luar Mac, buat Worker uji hanya dari direktori `worker`. Batasi alamat yang boleh memanggilnya, gunakan penyimpanan kuota `BUDGET` dan tempatkan `TICKET_SECRET` serta `QUOTA_SECRET` sebagai dua rahasia terpisah. Verifikasi proyek dan model, batas gratis, wilayah, usia peserta dan ketentuan penggunaan data sebelum mempertimbangkan Gemini. Selama belum dipastikan, pertahankan `external:false`, `AI_ENABLED=false` dan batas global nol. Jangan menyimpan kunci di GitHub atau percakapan.
4. Bila kelak disetujui, uji ulang koneksi eksternal memakai kalimat buatan, pemeriksaan kuota dan persetujuan pengguna. Ukur waktu dan biaya nyata sebelum keputusan rilis. Pisahkan konfigurasi produksi dari simulasi di `config/uji.js`. Siapkan salinan rilis, cadangkan versi aktif dan mintakan persetujuan produksi tersendiri.
5. Jika terjadi masalah, pertahankan atau kembalikan versi sebelumnya, matikan AI eksternal, dan perbarui versi penyimpanan luring. Pertahankan data belajar dan akun. Prosedur ini belum diterapkan ke situs aktif.
