# Dashboard Belajar SKD CPNS 2026

Dashboard pribadi untuk persiapan SKD: jadwal 8 minggu, latihan soal per tanggal, catatan tryout, dan data pelamar CPNS.

## Isi folder
- `index.html` — halaman utama
- `assets/style.css` — tampilan
- `assets/app.js` — logika dashboard (progres disimpan di localStorage browser)
- `assets/data.js` — jadwal belajar, data pelamar tersimpan (cadangan), dan daftar referensi
- `assets/quiz.js` — bank soal + generator soal hitungan
- `api/pelamar.js` — fungsi serverless Vercel yang mengambil tabel pelamar dari rekrutmencpns.id/formasi

## Deploy ke Vercel
1. Upload/push seluruh folder ini (termasuk folder `api`) ke repo GitHub.
2. Di vercel.com: Add New → Project → import repo → Deploy. Tidak perlu build command.
3. Data pelamar otomatis diambil lewat `/api/pelamar` (cache 30 menit).
   Kalau gagal (misalnya struktur situs sumber berubah), dashboard memakai data tersimpan per 8 Des 2026.

Bisa juga dibuka langsung dengan double-click `index.html`, tapi data pelamar akan memakai data tersimpan.

## Catatan
- Progres hanya tersimpan di browser yang dipakai. Gunakan "Simpan backup" / "Pulihkan backup" untuk pindah perangkat.
- Soal latihan dibuat untuk berlatih, bukan soal resmi SKD.
- Data pelamar bersumber dari rekrutmencpns.id (situs independen, dari infografis BKN). Gunakan untuk keperluan pribadi.
