# Panduan kerja Tsingshan Mandarin

- Baca `PROGRESS.md` dan bagian relevan `PROJECT_SPEC.md`. Kerjakan satu perubahan teruji per langkah. Ikuti keputusan terbaru pemilik tentang fase dan penerapan.
- Gunakan cabang uji untuk penerjemah. Sebelum mengubah inti, cek persetujuan Fase 1. Pisahkan persetujuan produksi, perubahan domain dan aktivasi layanan berbayar.
- Pertahankan tema, logo, navigasi, ID sumber, profil, rekaman, paket ujian, data lama dan jalur relatif Pages. `index.html` dan `TSINGSHAN_MANDARIN_HSK1_6.html` harus identik.
- Pakai kembali indeks, detail, akun, personal, sinkronisasi, grammar dan permainan. Jangan membuat salinan kamus atau akun. Jaga kemampuan luring dan perubahan versi cache saat aset aktif berubah.
- Simpan posisi menurut titik kode teks asli. Pastikan urutan dapat dirangkai kembali, termasuk pengulangan, spasi dan tanda baca. Tandai ketidakpastian. Jangan menebak level, arti atau pasangan kata.
- Render data sebagai teks. Validasi JSON, autentikasi, peran dan kuota di server. Jangan menyimpan teks pribadi di cache publik, log atau riwayat otomatis. Izin penggunaan AI dan kontribusi harus terpisah. Semua rahasia di layanan penyimpanan rahasia.
- Tes dari akar repositori. Jalankan `python3 scripts/validate_v10.py`, seluruh `node scripts/test_*.js` satu per satu, `node scripts/audit_usage_coverage.js`, `node --check service-worker.js` dan `cmp index.html TSINGSHAN_MANDARIN_HSK1_6.html`. Tambahkan uji khusus perilaku yang berubah. Periksa perbedaan materi sebelum memperbarui kunci integritas.
- Laporkan cakupan, masalah yang belum selesai, hasil nyata dan simulasi secara terpisah. Catat di `PROGRESS.md` sebelum menyerahkan perubahan.
