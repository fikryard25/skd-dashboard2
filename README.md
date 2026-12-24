# mySKD · Dashboard Belajar SKD CPNS 2026

Dashboard untuk rekan-rekan dalam membantu persiapan Seleksi Kompetensi Dasar (SKD) CPNS: jadwal belajar sampai hari ujian, latihan soal harian, latihan dari booklet PDF, catatan tryout, analisis progres, dan data pelamar CPNS.

Live: **[skd-dashboard2.vercel.app](https://skd-dashboard2.vercel.app)**

## Fitur

- **Jadwal otomatis**: dibuat dari tanggal mulai, tanggal SKD, waktu belajar per hari, mode akhir pekan, dan bagian terlemah. Terbagi 4 fase (Fondasi, Penguatan, Simulasi, Pemantapan) dan bisa dilihat per minggu atau sebagai kalender sebulan.
- **Belajar Harian**: sesi utama, latihan soal harian, latihan booklet, kegiatan tambahan, dan progres hari ini.
- **Latihan soal harian**: soal TIU, TWK, dan TKP lengkap dengan penjelasan. Porsinya condong ke bagian terlemah.
- **Latihan booklet**: peta halaman booklet PDF milik pengguna (halaman soal, nomor, sub-materi, dan letak kunci). Skornya diisi manual dan ikut dihitung di analisis.
- **Progres Skor**:
  - Tryout: tren skor dan riwayat.
  - Latihan: tren akurasi, rapor mingguan (spider diagram), akurasi per kategori, dan sub-materi prioritas.
  - Riwayat: semua soal yang pernah dijawab, dengan jawaban benar dan penjelasan.
- **Streak** belajar dengan satu nyawa cadangan per minggu.
- **Pelamar CPNS**: jumlah pelamar dan submit per instansi, diurutkan dari yang paling ketat.
- **Referensi**: daftar referensi bawaan dan referensi pribadi.
- **Sinkron antar perangkat** lewat login Google.

## Teknologi

- HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa build step.
- [Firebase](https://firebase.google.com) Authentication (Google) dan Cloud Firestore untuk menyimpan data pengguna.
- [Vercel](https://vercel.com) untuk hosting dan fungsi serverless di folder `api/`.

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `style.css` | Tampilan (tema gelap) |
| `app.js` | Logika dashboard: tampilan, latihan, booklet, progres, streak, pengaturan |
| `sync.js` | Login Google dan sinkron data ke Firestore |
| `plan.js` | Penyusun jadwal belajar |
| `quiz.js` | Bank soal latihan dan generator soal hitungan |
| `bank.js` | Peta booklet: nama file, halaman, nomor, sub-materi, letak kunci. Tidak berisi isi soal. |
| `data.js` | Data cadangan pelamar, daftar instansi, dan referensi bawaan |
| `api/pelamar.js` | Mengambil tabel pelamar dari rekrutmencpns.id, dengan data cadangan kalau gagal |
| `api/formasi.js` | Daftar instansi dan jabatan untuk pilihan di Pengaturan |

## Keamanan data

- **Setiap pengguna harus login dengan Google.** Data belajarnya disimpan di dokumen Firestore `users/{uid}` miliknya sendiri, dan juga di localStorage browser yang dipakai.
- **Konfigurasi Firebase di `sync.js` memang publik.** Konfigurasi itu hanya menunjuk ke project Firebase dan tidak memberi akses ke data.
- **Aturan Firestore yang dipakai:**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Dengan aturan ini, data pengguna hanya bisa dibaca dan diubah oleh akun pemiliknya. Pengguna lain, termasuk yang sudah login, tidak bisa membukanya.

## Menjalankan sendiri

1. Fork repository ini, lalu import ke Vercel (Add New → Project). Tidak perlu build command.
2. Buat project Firebase sendiri:
   - Aktifkan **Authentication → Google** dan **Cloud Firestore**.
   - Pasang aturan Firestore di atas.
   - Tambahkan domain Vercel-mu di **Authentication → Settings → Authorized domains**.
3. Ganti isi `firebaseConfig` di `sync.js` dengan konfigurasi project Firebase-mu.

Fitur latihan booklet memakai peta di `bank.js`, yang disusun untuk koleksi booklet PDF tertentu. Kalau kamu tidak punya file yang sama, fitur ini bisa diabaikan.

## Catatan

- Soal latihan di dashboard dibuat untuk berlatih, bukan soal resmi SKD.
- Booklet PDF tidak disertakan di repository ini. Dashboard hanya menyimpan peta halamannya.
- Data pelamar bersumber dari [rekrutmencpns.id](https://rekrutmencpns.id/formasi), yang merangkum infografis BKN. Gunakan sebagai gambaran, bukan data resmi.
- Ambang lolos mengikuti KepmenPANRB untuk CPNS 2026: TWK 65, TIU 80, TKP 166 (formasi umum).

---

© 2026 mySKD · dibuat oleh [Fikry Ardi Fatma](https://www.linkedin.com/in/fikry-ardi-fatma/)
