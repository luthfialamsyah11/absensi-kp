# Absensi KP

Aplikasi web absensi harian, logbook kegiatan, pengaturan jadwal kerja, dan dokumentasi proyek Kerja Praktik (KP) berbasis React, TypeScript, Tailwind CSS, dan Firebase.

## Fitur Utama

- **Autentikasi Google per Akun:** Setiap akun Google memiliki data absensi, profil, jadwal kerja, dan proyek KP yang terpisah dan privat.
- **Absen Masuk & Pulang:** Pilihan mode kerja (`WFO`, `WFH`, `Lapangan`), status kehadiran (`Hadir`, `Terlambat`, `Izin`, `Sakit`), pencatatan durasi otomatis, dan koordinat GPS opsional.
- **Jadwal Masuk & Pulang KP Mandiri:** Pengaturan hari kerja (Senin–Minggu) serta jam masuk dan pulang masing-masing akun.
- **Dokumentasi Proyek KP:** Halaman spesifikasi proyek per akun lengkap dengan tech stack, pembagian role (RBAC), dan matriks hak akses.
- **Rekap & Ekspor Laporan:** Ekspor riwayat ke format CSV dan pratinjau cetak laporan resmi ukuran A4 (HTML / PDF).
- **Tema Terang & Gelap:** Mendukung mode terang dan mode gelap langsung dari dalam aplikasi.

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
