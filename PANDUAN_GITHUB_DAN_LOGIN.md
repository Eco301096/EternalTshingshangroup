# Panduan pengelola Tsingshan Mandarin

## Penerbitan

Situs memakai GitHub Pages pada alamat https://eco301096.github.io/EternalTshingshangroup/. Perubahan berikutnya diterbitkan melalui cabang main di akar repositori yang sama. Ambil versi terkini sebelum mengedit agar revisi orang lain tetap tersimpan. Jalankan pengujian di README.md dan periksa situs setelah proses penerbitan selesai.

Simpan folder audio, pdf, assets, config, data, documents, audit dan scripts beserta berkas di akar proyek. Biarkan .nojekyll berada sejajar dengan index.html. Berkas instalasi memakai alamat relatif. Jika isi berkas yang tersimpan untuk pemakaian luring berubah, naikkan VERSION di service-worker.js dan uji unduhan ulang.

Untuk meninjau versi sebelum pembaruan, buka cabang backup/sebelum-kamus-hsk79-a075ab3. Pemulihan dapat dilakukan dengan membalikkan commit pembaruan di cabang utama tanpa menghapus riwayat.

## Akun dan progres

- Situs terhubung ke Firebase tsingshan-mandarin. Konfigurasi web berada di config/firebase-config.js. Autentikasi Google memakai domain eco301096.github.io. Rahasia akun layanan dan kata sandi harus disimpan di luar repositori.
- Menu → Akun Google membuka pilihan masuk. Gunakan koneksi internet dan izinkan jendela masuk. Saat menggunakan komputer bersama, keluar dari akun setelah selesai.
- Tamu memiliki profil lokal tersendiri. Saat masuk, aplikasi menyinkronkan progres kosakata, grammar, radikal, kesalahan dan hasil ujian selesai per akun. Sesi ujian berjalan dan riwayat pencarian tetap di perangkat. Pengaturan tema, bahasa menu dan arah belajar baru disinkronkan setelah masuk. Enam paket arsip memakai penyimpanan lokal.
- Aturan Cloud Firestore di firestore.rules membatasi akses ke progres pemilik akun. Pengubahan berkas di GitHub tidak otomatis menerbitkan aturan ke Firebase.
- Uji dengan profil tamu dan akun uji. Tandai satu kata, tunggu sinkronisasi selesai, lalu cek di perangkat kedua. Setelah keluar, pastikan profil tamu muncul lagi. Jika koneksi terputus, periksa status sinkronisasi sebelum berpindah perangkat.
