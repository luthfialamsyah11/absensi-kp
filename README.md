# Presensi KP

Aplikasi web presensi harian, logbook kegiatan, pengaturan jadwal kerja, dan dokumentasi proyek Kerja Praktik (KP) **Universitas Buana Perjuangan Karawang** berbasis React, TypeScript, Tailwind CSS, dan Firebase.

## Fitur Utama

- **Autentikasi Google per Akun:** Setiap akun Google memiliki data presensi, profil, jadwal kerja, dan proyek KP yang terpisah dan privat.
- **Beranda Presensi:** Catat presensi masuk & pulang (`WFO`, `WFH`, `Lapangan`), status kehadiran (`Hadir`, `Terlambat`, `Izin`, `Sakit`), durasi kerja otomatis, dan koordinat GPS opsional.
- **Riwayat & Logbook:** Daftar logbook harian lengkap dengan pencarian, filter mode/status/bulan, ubah/hapus entri, dan penyesuaian jam otomatis sesuai jadwal.
- **Proyek KP Mandiri:** Dokumentasi proyek per akun lengkap dengan deskripsi, tahap pengerjaan, tech stack, pembagian role (RBAC), dan matriks hak akses.
- **Rekap & Unduh Laporan:** Unduh laporan resmi ukuran A4 langsung ke **PDF**, **HTML**, maupun **CSV** dari HP, tablet, atau desktop tanpa dialog print.
- **Pengaturan & 3 Mode Tema:** Pengaturan identitas, target KP, jadwal masuk–pulang Senin–Minggu, serta pilihan tema **Terang**, **Sistem**, dan **Gelap**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Build & Pengecekan Tipe

```bash
npm run lint
npm run build
```

## Konfigurasi Firebase

- Konfigurasi aplikasi berada di `src/config/firebase.json`.
- Aturan keamanan Cloud Firestore berada di `firestore.rules`.
- Pastikan domain hosting (misalnya domain Vercel) sudah didaftarkan di **Firebase Console → Authentication → Settings → Authorized domains**.
