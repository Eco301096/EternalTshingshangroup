# Tsingshan Mandarin · 青山集团

Situs belajar Mandarin ini diterbitkan dari cabang `main` repositori `Eco301096/EternalTshingshangroup`. Buka Menu untuk berpindah kegiatan. Tamu bisa belajar tanpa akun.

## Materi

- **Kosakata HSK 1–6** memuat 5.001 entri. Setiap entri memiliki kelas kata, contoh penggunaan dan kolokasi dengan pinyin serta terjemahan Indonesia. Lihat STATUS_AUDIT_KOSAKATA.md untuk cakupan sinonim dan antonim.
- **Grammar HSK 1–5** mencakup 150 pola dan 334 contoh. Setiap pola mempunyai minimal dua contoh beserta penjelasan. Pemetaan 108 topik ada di scripts/test_grammar.js. Topik 1.4 dan 1.12 dipetakan berdasarkan judul.
- **Radikal** memuat 214 radikal Kangxi. Kegiatan lain meliputi kartu kosakata, flashcard, kuis, pencocokan dan revisi.
- **Ujian** memuat 23 paket HSK 2–5 dan enam paket lama pada Arsip Ujian HSK 6.

## Format simulasi terarah

| Tingkat | Menyimak mengikuti rekaman | Membaca | Menulis |
| --- | ---: | ---: | ---: |
| HSK 2 | 25 soal | 25 soal · 25 menit | 10 soal · 10 menit |
| HSK 3 | 30 soal | 30 soal · 30 menit | 10 soal · 20 menit |
| HSK 4 | 32 soal | 32 soal · 30 menit | 6 soal · 25 menit |
| HSK 5 | 35 soal | 35 soal · 35 menit | 2 soal · 40 menit |

HSK 2 dan 3 menggunakan pilihan atau susun kata. HSK 4 dan 5 meminta jawaban ketik. Mode paket asli tetap tersedia dengan jumlah soal dari berkas sumber. Soal tambahan untuk latihan menulis HSK 2 terpisah dari paket asli.

## Pemakaian dan pemeliharaan

Gunakan Menu → Akun Google untuk menyinkronkan progres. Progres tamu tersimpan di perangkat. Unduh paket saat terhubung internet jika ingin berlatih tanpa jaringan. Lihat PANDUAN_GITHUB_DAN_LOGIN.md untuk panduan pemeliharaan dan batas sinkronisasi.

CSV kosakata dan contoh di dalam aplikasi memuat versi terbaru. Excel V9 dan catatan analisis serta validasi bernomor versi dipertahankan sebagai arsip.

## Pemeriksaan sebelum publikasi

Jalankan dari akar proyek dengan Python 3 dan Node.js.

```sh
python3 scripts/validate_v10.py
node scripts/test_grammar.js
node scripts/audit_usage_coverage.js
node scripts/test_target.js
node scripts/test_profiles_and_matching.js
node scripts/test_sync.js
```

Validator dasar mengunci 18 paket HSK 3–5, 46 pola dasar dan data kosakata. Tes lanjutan memeriksa seluruh paket aktif, tambahan materi, dan perilaku aplikasi.
