import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Database,
  Eye,
  Lock,
  Server,
  Shield,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { UNIVERSITY_NAME } from '../types';

type ProjectRoleKey = 'admin' | 'sekretaris' | 'resepsionis';

interface RoleDetail {
  key: ProjectRoleKey;
  title: string;
  subtitle: string;
  summary: string;
  capabilities: {
    module: string;
    access: 'Penuh' | 'Input & Lihat' | 'Lihat Saja' | 'Tidak Ada Akses';
    note: string;
  }[];
}

const ROLE_DETAILS: RoleDetail[] = [
  {
    key: 'admin',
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
    key: 'sekretaris',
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
    key: 'resepsionis',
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
];

const RBAC_MATRIX: {
  feature: string;
  admin: string;
  sekretaris: string;
  resepsionis: string;
}[] = [
  {
    feature: 'Buku Tamu — Lihat Daftar Tamu',
    admin: 'Ya',
    sekretaris: 'Ya (Lihat)',
    resepsionis: 'Ya',
  },
  {
    feature: 'Buku Tamu — Tambah Tamu',
    admin: 'Ya',
    sekretaris: 'Tidak',
    resepsionis: 'Ya',
  },
  {
    feature: 'Jadwal Rapat — Lihat Jadwal',
    admin: 'Ya',
    sekretaris: 'Ya',
    resepsionis: 'Ya (Lihat)',
  },
  {
    feature: 'Jadwal Rapat — Tambah Jadwal',
    admin: 'Ya',
    sekretaris: 'Ya',
    resepsionis: 'Tidak',
  },
  {
    feature: 'Ruang Rapat — Lihat & Tambah Ruang',
    admin: 'Ya',
    sekretaris: 'Ya',
    resepsionis: 'Tidak',
  },
  {
    feature: 'Manajemen User — Tambah User',
    admin: 'Ya',
    sekretaris: 'Tidak',
    resepsionis: 'Tidak',
  },
  {
    feature: 'IT Support (Hardware & Software)',
    admin: 'Ya (Khusus Admin)',
    sekretaris: 'Tidak',
    resepsionis: 'Tidak',
  },
];

function getAccessTextClass(access: RoleDetail['capabilities'][number]['access']): string {
  switch (access) {
    case 'Penuh':
    case 'Input & Lihat':
      return 'text-emerald-700 dark:text-[#4ADE80]';
    case 'Lihat Saja':
      return 'text-blue-600 dark:text-[#60A5FA]';
    case 'Tidak Ada Akses':
      return 'text-slate-500';
  }
}

export const ProjectView: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<ProjectRoleKey>('admin');
  const activeRole = ROLE_DETAILS.find((r) => r.key === selectedRole) || ROLE_DETAILS[0];

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-emerald-700 dark:text-[#4ADE80]">
              Proyek Kerja Praktik · {UNIVERSITY_NAME}
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold font-display text-slate-900 dark:text-white">
              Sistem Buku Tamu &amp; Manajemen Rapat
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Aplikasi pengelolaan buku tamu, ruang rapat, jadwal rapat, manajemen user, dan
              layanan IT Support (hardware &amp; software) berbasis arsitektur REST API dan
              multi-platform Web &amp; Mobile.
            </p>
          </div>
          <div className="sm:text-right shrink-0 space-y-0.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80 dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">Tahap Saat Ini</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Siap Deployment</p>
            <p className="text-xs text-slate-500">Belum di-deploy ke server</p>
          </div>
        </div>
      </section>

      {/* 4 Single-Level Highlight KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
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
        ].map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-3.5 sm:p-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="text-lg sm:text-xl font-semibold font-mono-num text-slate-900 dark:text-white mt-1">
              {item.value}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
              {item.sub}
            </p>
          </motion.div>
        ))}
      </section>

      {/* Interactive Role Access Explorer */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden">
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
              <span>Pembagian 3 Role Akses (RBAC)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih peran untuk melihat detail fitur yang dapat diakses maupun dibatasi.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 w-full sm:w-auto shrink-0">
            {ROLE_DETAILS.map((role) => {
              const isSelected = selectedRole === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => setSelectedRole(role.key)}
                  className={`relative px-2 sm:px-3 py-1.5 min-h-[38px] sm:min-h-[34px] text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap text-center ${
                    isSelected
                      ? 'text-blue-700 dark:text-[#60A5FA]'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="project-role-tab"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-white dark:bg-[#3B82F6]/15 shadow-xs dark:shadow-none border border-slate-200/80 dark:border-transparent"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{role.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeRole.key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-[#0D1320]/50 border-b border-slate-200/80 dark:border-slate-800/80 space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {activeRole.title} —{' '}
                <span className="text-slate-600 dark:text-slate-300 font-normal">
                  {activeRole.subtitle}
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {activeRole.summary}
              </p>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {activeRole.capabilities.map((cap) => (
                <div
                  key={cap.module}
                  className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {cap.module}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{cap.note}</p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 inline-flex items-center gap-1.5 ${getAccessTextClass(
                      cap.access
                    )}`}
                  >
                    {cap.access === 'Tidak Ada Akses' ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : cap.access === 'Lihat Saja' ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>{cap.access}</span>
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Complete RBAC Matrix Table */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white">
            Matriks Perbandingan Hak Akses Fitur
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ringkasan izin akses untuk fitur Buku Tamu, Jadwal &amp; Ruang Rapat, User, dan IT
            Support.
          </p>
        </div>

        {/* Mobile Stacked Matrix */}
        <div className="md:hidden divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {RBAC_MATRIX.map((row) => (
            <div key={row.feature} className="p-4 space-y-2.5">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                {row.feature}
              </p>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="block text-slate-500">Admin</span>
                  <span className="text-emerald-700 dark:text-[#4ADE80] font-medium">
                    {row.admin}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Sekretaris</span>
                  <span
                    className={
                      row.sekretaris === 'Tidak'
                        ? 'text-slate-500'
                        : row.sekretaris.includes('Lihat')
                          ? 'text-blue-600 dark:text-[#60A5FA]'
                          : 'text-emerald-700 dark:text-[#4ADE80] font-medium'
                    }
                  >
                    {row.sekretaris}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Resepsionis</span>
                  <span
                    className={
                      row.resepsionis === 'Tidak'
                        ? 'text-slate-500'
                        : row.resepsionis.includes('Lihat')
                          ? 'text-blue-600 dark:text-[#60A5FA]'
                          : 'text-emerald-700 dark:text-[#4ADE80] font-medium'
                    }
                  >
                    {row.resepsionis}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1320]/50">
                <th className="py-3 px-5">Fitur / Modul</th>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">Sekretaris</th>
                <th className="py-3 px-4">Resepsionis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
              {RBAC_MATRIX.map((row) => (
                <tr
                  key={row.feature}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/25 transition-colors"
                >
                  <td className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200">
                    {row.feature}
                  </td>
                  <td className="py-3 px-4 text-emerald-700 dark:text-[#4ADE80] font-medium whitespace-nowrap">
                    {row.admin}
                  </td>
                  <td
                    className={`py-3 px-4 whitespace-nowrap ${
                      row.sekretaris === 'Tidak'
                        ? 'text-slate-500'
                        : row.sekretaris.includes('Lihat')
                          ? 'text-blue-600 dark:text-[#60A5FA]'
                          : 'text-emerald-700 dark:text-[#4ADE80] font-medium'
                    }`}
                  >
                    {row.sekretaris}
                  </td>
                  <td
                    className={`py-3 px-4 whitespace-nowrap ${
                      row.resepsionis === 'Tidak'
                        ? 'text-slate-500'
                        : row.resepsionis.includes('Lihat')
                          ? 'text-blue-600 dark:text-[#60A5FA]'
                          : 'text-emerald-700 dark:text-[#4ADE80] font-medium'
                    }`}
                  >
                    {row.resepsionis}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Architecture & Tech Stack */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Server className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                1. Backend (REST API)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Arsitektur server &amp; basis data relasional
              </p>
            </div>
          </div>
          <dl className="divide-y divide-slate-200/70 dark:divide-slate-800/60 text-xs">
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Bahasa Pemrograman</dt>
              <dd className="font-mono-num text-slate-900 dark:text-slate-100 font-medium text-right">
                PHP 8.3
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Framework</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                Laravel 13
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Autentikasi</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                Laravel Sanctum (Token Login)
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>Database</span>
              </dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">MySQL</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Smartphone className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                2. Frontend (Web &amp; Mobile)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Antarmuka responsif web &amp; siap Android/iOS
              </p>
            </div>
          </div>
          <dl className="divide-y divide-slate-200/70 dark:divide-slate-800/60 text-xs">
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Bahasa Pemrograman</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                TypeScript 6, HTML &amp; SCSS
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Framework</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                Angular 22 + Ionic 9
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Mobile Bridge</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                Capacitor 8 (Android / iOS ready)
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Library Pendukung</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                ExcelJS, RxJS, Ionicons
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Special Feature Callout: IT Support */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Wrench className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Fitur Tambahan Eksklusif Admin: IT Support (Hardware &amp; Software)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-2xl">
              Dilengkapi pencatatan penanganan IT Support untuk kendala hardware maupun software
              yang terisolasi khusus untuk role Admin sehingga tidak tampil di akun Sekretaris
              maupun Resepsionis.
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-emerald-700 dark:text-[#4ADE80] shrink-0">
          Terintegrasi &amp; Rapi
        </span>
      </section>
    </div>
  );
};
