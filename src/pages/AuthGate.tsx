import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import { Check, Copy, Lock, Moon, Sun } from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '@/lib/firebase';
import { UNIVERSITY_NAME } from '@/types';

export interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const HERO_WORDS = ['Catat', 'kehadiran', '&', 'logbook', 'Kerja', 'Praktik', 'Anda.'];

const PREVIEW_ROWS = [
  {
    day: '#14',
    date: 'Sel, 01 Des',
    mode: 'WFO',
    time: '07:30–16:30',
    note: 'Integrasi endpoint autentikasi dan uji hak akses role.',
  },
  {
    day: '#13',
    date: 'Sen, 30 Nov',
    mode: 'WFO',
    time: '07:00–16:00',
    note: 'Review struktur tabel database dan validasi form jadwal.',
  },
  {
    day: '#12',
    date: 'Jum, 27 Nov',
    mode: 'WFH',
    time: '07:00–16:00',
    note: 'Penyusunan dokumentasi proyek dan ekspor rekap mingguan.',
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

export const AuthGate: React.FC<AuthGateProps> = ({ theme, onToggleTheme }) => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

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

  const isDark = theme === 'dark';
  const liveClock = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#EDEDED] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="h-14 border-b border-[#EAEAEA] dark:border-[#1F1F1F] bg-[#FAFAFA]/90 dark:bg-[#0A0A0A]/90 backdrop-blur-sm px-5 sm:px-8 flex items-center sticky top-0 z-20">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className="w-6 h-6 rounded-md bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
                <path
                  d="M4.5 10.5L8.2 14.2L15.5 6.3"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight">Absensi KP</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Mode terang' : 'Mode gelap'}
              title={isDark ? 'Mode terang' : 'Mode gelap'}
              className="w-8 h-8 rounded-md border border-[#EAEAEA] dark:border-[#242424] bg-white dark:bg-[#111111] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="h-8 px-3.5 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {signingIn ? 'Menghubungkan...' : 'Masuk'}
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 flex items-center px-5 sm:px-8 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Headline, Description, Sign-in CTA */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{UNIVERSITY_NAME}</span>
            </motion.div>

            <h1 className="text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#0A0A0A] dark:text-white">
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
                      duration: 0.48,
                      delay: 0.06 + idx * 0.045,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm sm:text-[15px] text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-md"
            >
              Catat jam masuk dan pulang, atur jadwal kerja sendiri, kelola dokumentasi proyek KP,
              dan ekspor laporan resmi dalam satu tempat yang rapi.
            </motion.p>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300 space-y-2 max-w-md"
              >
                <p className="leading-relaxed">{errorMsg}</p>
                {unauthorizedHost && (
                  <div className="flex items-center justify-between gap-2 rounded bg-white dark:bg-[#0A0A0A] border border-red-200 dark:border-[#262626] px-2.5 py-1.5">
                    <code className="font-mono-num text-[11px] text-[#0A0A0A] dark:text-[#EDEDED] truncate">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0A0A0A] dark:text-white shrink-0 cursor-pointer"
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="pt-1 space-y-3"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center gap-2.5 text-sm font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <GoogleMark />
                <span>{signingIn ? 'Membuka Akun Google...' : 'Lanjutkan dengan Google'}</span>
              </motion.button>

              <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Data absensi, jadwal, dan proyek terpisah untuk setiap akun Google.</span>
              </p>
            </motion.div>

            {/* Compact Spec Row */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.52 }}
              className="pt-5 border-t border-[#EAEAEA] dark:border-[#1F1F1F] grid grid-cols-3 gap-4 max-w-md text-xs"
            >
              <div>
                <p className="font-medium text-[#0A0A0A] dark:text-white">Jadwal Mandiri</p>
                <p className="text-neutral-500 mt-0.5">Kustom per hari</p>
              </div>
              <div>
                <p className="font-medium text-[#0A0A0A] dark:text-white">Proyek KP</p>
                <p className="text-neutral-500 mt-0.5">Stack &amp; RBAC</p>
              </div>
              <div>
                <p className="font-medium text-[#0A0A0A] dark:text-white">Ekspor Cepat</p>
                <p className="text-neutral-500 mt-0.5">CSV &amp; Cetak A4</p>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Monochrome Live Ledger Preview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.46, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
              {/* Header Bar */}
              <div className="px-4 py-3 bg-[#FAFAFA] dark:bg-[#141414] border-b border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="text-xs font-medium text-[#0A0A0A] dark:text-white truncate">
                    Logbook Kehadiran KP
                  </span>
                </div>
                <span className="font-mono-num text-xs font-medium text-[#0A0A0A] dark:text-[#EDEDED] px-2 py-0.5 rounded bg-white dark:bg-[#0A0A0A] border border-[#EAEAEA] dark:border-[#242424]">
                  {liveClock}
                </span>
              </div>

              {/* Progress Strip */}
              <div className="px-4 py-3 border-b border-[#EAEAEA] dark:border-[#1F1F1F] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-500">Capaian hari kerja</span>
                  <span className="font-mono-num font-medium text-[#0A0A0A] dark:text-white">
                    14 / 60 hari
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-[#222222] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 0.24 }}
                    transition={{ duration: 0.65, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-[#0A0A0A] dark:bg-white"
                  />
                </div>
              </div>

              {/* Ledger Rows */}
              <div className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
                {PREVIEW_ROWS.map((row, idx) => (
                  <motion.div
                    key={row.day}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.38,
                      delay: 0.26 + idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="px-4 py-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="font-mono-num font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                          {row.date}
                        </span>
                        <span className="font-mono-num text-neutral-500">{row.day}</span>
                        <span className="text-[11px] text-neutral-500">· {row.mode}</span>
                      </div>
                      <span className="font-mono-num text-[11px] text-neutral-500 whitespace-nowrap">
                        {row.time}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 pl-3.5 line-clamp-1">
                      {row.note}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Footer Strip */}
              <div className="px-4 py-2.5 bg-[#FAFAFA] dark:bg-[#141414] border-t border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-between text-[11px] text-neutral-500">
                <span>Tersimpan otomatis per akun</span>
                <span className="font-mono-num">Cloud Firestore</span>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-12 border-t border-[#EAEAEA] dark:border-[#1F1F1F] px-5 sm:px-8 flex items-center">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between text-xs text-neutral-500">
          <span>By Luthfi Alamsyah Harahap · 2026</span>
          <span className="hidden sm:inline">Absensi &amp; Logbook Kerja Praktik</span>
        </div>
      </footer>
    </div>
  );
};
