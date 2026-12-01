import type { UserProject, WorkSchedule } from './types';

export const OWNER_EMAIL = 'bosspopoll5@gmail.com';

export function isOwnerAccount(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase() === OWNER_EMAIL;
}

export const OWNER_DEFAULT_SCHEDULE: WorkSchedule = {
  days: {
    senin: { enabled: true, checkIn: '07:00', checkOut: '16:00' },
    selasa: { enabled: true, checkIn: '07:30', checkOut: '16:30' },
    rabu: { enabled: true, checkIn: '07:30', checkOut: '16:30' },
    kamis: { enabled: true, checkIn: '07:30', checkOut: '16:30' },
    jumat: { enabled: true, checkIn: '07:00', checkOut: '16:00' },
    sabtu: { enabled: false, checkIn: '', checkOut: '' },
    minggu: { enabled: false, checkIn: '', checkOut: '' },
  },
};

export const OWNER_DEFAULT_PROJECT: UserProject = {
  title: 'Sistem Buku Tamu & Manajemen Rapat',
  description:
    'Aplikasi pengelolaan buku tamu, ruang rapat, jadwal rapat, manajemen user, dan layanan IT Support (hardware & software) berbasis arsitektur REST API dan multi-platform Web & Mobile.',
  stageLabel: 'Siap Deployment',
  stageNote: 'Belum di-deploy ke server',
  repoUrl: '',
  kpis: [
    {
      label: 'Role Akses',
      value: '3 Role',
      sub: 'Admin · Sekretaris · Resepsionis',
    },
    {
      label: 'Modul Utama',
      value: '5 Modul',
      sub: 'Tamu, Jadwal, Ruang, User, IT',
    },
    {
      label: 'Backend Stack',
      value: 'Laravel 13',
      sub: 'PHP 8.3 · Sanctum · MySQL',
    },
    {
      label: 'Frontend Stack',
      value: 'Angular 22',
      sub: 'Ionic 9 · Capacitor 8 · ExcelJS',
    },
  ],
  roles: [
    {
      id: 'admin',
      title: 'Admin',
      subtitle: 'Akses penuh seluruh sistem tanpa terkecuali',
      summary:
        'Memiliki kendali penuh terhadap Buku Tamu, Jadwal Rapat, Ruang Rapat, Manajemen User (tambah & kelola akun), serta modul eksklusif IT Support (Hardware & Software).',
      capabilities: [
        {
          module: 'Buku Tamu',
          access: 'Penuh',
          note: 'Melihat daftar tamu, menambah data tamu, serta mengelola catatan kunjungan.',
        },
        {
          module: 'Jadwal Rapat',
          access: 'Penuh',
          note: 'Membuat, melihat, memperbarui, dan mengatur seluruh agenda rapat.',
        },
        {
          module: 'Ruang Rapat',
          access: 'Penuh',
          note: 'Melihat, menambah, dan mengelola data ketersediaan ruang rapat.',
        },
        {
          module: 'Manajemen User',
          access: 'Penuh',
          note: 'Menambahkan user baru dan mengatur role akses (Admin, Sekretaris, Resepsionis).',
        },
        {
          module: 'IT Support (Hardware & Software)',
          access: 'Penuh',
          note: 'Fitur tambahan khusus yang hanya dapat dilihat dan diakses oleh role Admin.',
        },
      ],
    },
    {
      id: 'sekretaris',
      title: 'Sekretaris',
      subtitle: 'Fokus pengelolaan Jadwal Rapat & Ruang Rapat',
      summary:
        'Fitur input difokuskan pada penambahan Jadwal Rapat dan Ruang Rapat. Dapat melihat Ruang Rapat (eksklusif dibanding Resepsionis), Jadwal Rapat, dan Buku Tamu tanpa akses tambah tamu maupun IT Support.',
      capabilities: [
        {
          module: 'Jadwal Rapat',
          access: 'Input & Lihat',
          note: 'Menambah jadwal rapat baru dan memantau seluruh agenda rapat.',
        },
        {
          module: 'Ruang Rapat',
          access: 'Input & Lihat',
          note: 'Menambah dan melihat data ruang rapat (tidak tersedia untuk Resepsionis).',
        },
        {
          module: 'Buku Tamu',
          access: 'Lihat Saja',
          note: 'Dapat memantau daftar tamu yang datang, tanpa akses menambah tamu.',
        },
        {
          module: 'Manajemen User',
          access: 'Tidak Ada Akses',
          note: 'Khusus untuk role Admin.',
        },
        {
          module: 'IT Support (Hardware & Software)',
          access: 'Tidak Ada Akses',
          note: 'Tersembunyi dan terkunci; hanya dapat dilihat oleh role Admin.',
        },
      ],
    },
    {
      id: 'resepsionis',
      title: 'Resepsionis',
      subtitle: 'Fokus layanan Buku Tamu (Tambah Tamu)',
      summary:
        'Fitur input difokuskan pada penambahan tamu di Buku Tamu. Dapat melihat daftar Buku Tamu dan Jadwal Rapat, namun tidak dapat melihat Ruang Rapat maupun fitur IT Support.',
      capabilities: [
        {
          module: 'Buku Tamu',
          access: 'Input & Lihat',
          note: 'Mencatat tamu baru yang datang dan melihat riwayat buku tamu.',
        },
        {
          module: 'Jadwal Rapat',
          access: 'Lihat Saja',
          note: 'Melihat jadwal rapat untuk membantu mengarahkan tamu yang berkunjung.',
        },
        {
          module: 'Ruang Rapat',
          access: 'Tidak Ada Akses',
          note: 'Akses melihat dan mengelola ruang rapat hanya untuk Sekretaris dan Admin.',
        },
        {
          module: 'Manajemen User',
          access: 'Tidak Ada Akses',
          note: 'Khusus untuk role Admin.',
        },
        {
          module: 'IT Support (Hardware & Software)',
          access: 'Tidak Ada Akses',
          note: 'Tersembunyi dan terkunci; hanya dapat dilihat oleh role Admin.',
        },
      ],
    },
  ],
  rbacMatrix: [
    {
      feature: 'Buku Tamu — Lihat Daftar Tamu',
      values: { admin: 'Ya', sekretaris: 'Ya (Lihat)', resepsionis: 'Ya' },
    },
    {
      feature: 'Buku Tamu — Tambah Tamu',
      values: { admin: 'Ya', sekretaris: 'Tidak', resepsionis: 'Ya' },
    },
    {
      feature: 'Jadwal Rapat — Lihat Jadwal',
      values: { admin: 'Ya', sekretaris: 'Ya', resepsionis: 'Ya (Lihat)' },
    },
    {
      feature: 'Jadwal Rapat — Tambah Jadwal',
      values: { admin: 'Ya', sekretaris: 'Ya', resepsionis: 'Tidak' },
    },
    {
      feature: 'Ruang Rapat — Lihat & Tambah Ruang',
      values: { admin: 'Ya', sekretaris: 'Ya', resepsionis: 'Tidak' },
    },
    {
      feature: 'Manajemen User — Tambah User',
      values: { admin: 'Ya', sekretaris: 'Tidak', resepsionis: 'Tidak' },
    },
    {
      feature: 'IT Support (Hardware & Software)',
      values: { admin: 'Ya (Khusus Admin)', sekretaris: 'Tidak', resepsionis: 'Tidak' },
    },
  ],
  techStacks: [
    {
      id: 'backend',
      title: '1. Backend (REST API)',
      subtitle: 'Arsitektur server & basis data relasional',
      icon: 'server',
      items: [
        { label: 'Bahasa Pemrograman', value: 'PHP 8.3' },
        { label: 'Framework', value: 'Laravel 13' },
        { label: 'Autentikasi', value: 'Laravel Sanctum (Token Login)' },
        { label: 'Database', value: 'MySQL' },
      ],
    },
    {
      id: 'frontend',
      title: '2. Frontend (Web & Mobile)',
      subtitle: 'Antarmuka responsif web & siap Android/iOS',
      icon: 'smartphone',
      items: [
        { label: 'Bahasa Pemrograman', value: 'TypeScript 6, HTML & SCSS' },
        { label: 'Framework', value: 'Angular 22 + Ionic 9' },
        { label: 'Mobile Bridge', value: 'Capacitor 8 (Android / iOS ready)' },
        { label: 'Library Pendukung', value: 'ExcelJS, RxJS, Ionicons' },
      ],
    },
  ],
  highlightTitle: 'Fitur Tambahan Eksklusif Admin: IT Support (Hardware & Software)',
  highlightDescription:
    'Dilengkapi pencatatan penanganan IT Support untuk kendala hardware maupun software yang terisolasi khusus untuk role Admin sehingga tidak tampil di akun Sekretaris maupun Resepsionis.',
  highlightBadge: 'Terintegrasi & Rapi',
};
