import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import {
  CalendarCheck2,
  CalendarClock,
  Check,
  ClipboardList,
  Copy,
  FileSpreadsheet,
  Layers,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '@/lib/firebase';
import { UNIVERSITY_NAME, type ThemeMode } from '@/types';

export interface AuthGateProps {
  theme: ThemeMode;
  onSelectTheme: (mode: ThemeMode) => void;
}

const HERO_WORDS = ['Catat', 'kehadiran', '&', 'logbook', 'Kerja', 'Praktik', 'Anda.'];

const PROJECT_MODULES: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}[] = [
  {
    icon: CalendarCheck2,
    title: 'Beranda Absen',
    desc: 'Absen masuk & pulang 1-klik (WFO, WFH, Lapangan), hitung durasi otomatis, dan koordinat GPS opsional.',
  },
  {
    icon: ClipboardList,
    title: 'Riwayat & Logbook',
    desc: 'Catatan kegiatan harian lengkap dengan pencarian, filter mode/status/bulan, ubah entri, dan sesuaikan jadwal.',
  },
  {
    icon: Layers,
    title: 'Proyek KP Mandiri',
    desc: 'Dokumentasi proyek sendiri per akun: deskripsi, tahap pengerjaan, tech stack, role akses (RBAC), dan matriks fitur.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Rekap & Unduh Laporan',
    desc: 'Pantau progres target hari & jam KP, serta unduh laporan resmi PDF A4 dan CSV langsung dari HP, tablet, atau desktop.',
  },
  {
    icon: CalendarClock,
    title: 'Profil & Jadwal Kerja',
    desc: 'Atur identitas peserta, target KP, serta jadwal masuk dan pulang Senin–Minggu sesuai tempat KP Anda.',
  },
];

const GoogleMark: React.FC = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthGate: React.FC<AuthGateProps> = ({ theme, onSelectTheme }) => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setUnauthorizedHost(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela masuk Google ditutup sebelum proses selesai.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Browser memblokir jendela popup. Izinkan popup lalu coba lagi.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(window.location.hostname);
        setErrorMsg(
          `Domain ini belum terdaftar di Authorized domains Firebase "${FIREBASE_PROJECT_ID}". Tambahkan domain di bawah pada Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setErrorMsg('Gagal masuk dengan akun Google. Silakan coba lagi.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      setCopiedHost(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-sm px-4 sm:px-8 flex items-center sticky top-0 z-20">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="w-7 h-7 shrink-0" />
            <span className="text-[13px] sm:text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
              Absensi KP
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeSwitcher
              value={theme}
              onChange={onSelectTheme}
              layoutId="auth-header-theme-pill"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="h-8 px-3 sm:px-3.5 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {signingIn ? 'Menghubungkan...' : 'Masuk'}
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center px-4 sm:px-8 py-8 sm:py-12 lg:py-16">
        <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, delay: 0.15, ease: [0.25, 0.1, 0.25, 1] }}
              className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>{UNIVERSITY_NAME}</span>
            </motion.div>

            <h1 className="text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--text-primary)]">
              {HERO_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="inline-block overflow-hidden mr-[0.24em] pb-[0.06em] -mb-[0.06em] align-bottom"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ opacity: 0, y: '100%' }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 1.25,
                      delay: 0.35 + idx * 0.22,
                      ease: [0.25, 0.1, 0.25, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.15, delay: 1.85, ease: [0.25, 0.1, 0.25, 1] }}
              className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed max-w-md"
            >
              Ruang kerja pribadi untuk mencatat kehadiran harian, menyusun logbook, mengatur jadwal
              masuk, dan mendokumentasikan proyek Kerja Praktik Anda.
            </motion.p>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300 space-y-2 max-w-md"
              >
                <p className="leading-relaxed">{errorMsg}</p>
                {unauthorizedHost && (
                  <div className="flex items-center justify-between gap-2 rounded bg-[var(--bg-input)] border border-red-200 dark:border-[var(--border-input)] px-2.5 py-1.5">
                    <code className="font-mono-num text-[11px] text-[var(--text-primary)] truncate">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-primary)] shrink-0 cursor-pointer"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.15, delay: 2.25, ease: [0.25, 0.1, 0.25, 1] }}
              className="pt-1 space-y-3"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center gap-2.5 text-sm font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <GoogleMark />
                <span>{signingIn ? 'Membuka Akun Google...' : 'Lanjutkan dengan Google'}</span>
              </motion.button>

              <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Data absensi, jadwal, dan proyek terpisah untuk setiap akun Google.</span>
              </p>
            </motion.div>
          </div>

          {/* Right Column: Real Modules Inside Absensi KP */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.15, delay: 0.65, ease: [0.25, 0.1, 0.25, 1] }}
            className="lg:col-span-6"
          >
            <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
              {/* Card Header */}
              <div className="px-5 py-3.5 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <h2 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    Fitur di Dalam Absensi KP
                  </h2>
                </div>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0">
                  5 Modul Utama
                </span>
              </div>

              {/* 5 Real Modules List */}
              <div className="divide-y divide-[var(--border-subtle)]">
                {PROJECT_MODULES.map((mod, idx) => {
                  const Icon = mod.icon;
                  return (
                    <motion.div
                      key={mod.title}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 1.0,
                        delay: 0.95 + idx * 0.24,
                        ease: [0.25, 0.1, 0.25, 1],
                      }}
                      className="px-5 py-3.5 flex items-start gap-3.5"
                    >
                      <div className="w-8 h-8 rounded-md bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)] text-[var(--nav-active-text)] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {mod.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          {mod.desc}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Card Footer */}
              <div className="px-5 py-2.5 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span>Privat per akun Google</span>
                <span className="font-mono-num">Cloud Firestore</span>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="min-h-12 py-3 border-t border-[var(--border-subtle)] px-4 sm:px-8 flex items-center">
        <div className="max-w-5xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-[var(--text-muted)] text-center sm:text-left">
          <span>By Luthfi Alamsyah Harahap · 2026</span>
          <span className="hidden sm:inline">Absensi &amp; Logbook Kerja Praktik</span>
        </div>
      </footer>
    </div>
  );
};
