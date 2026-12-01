import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import {
  ArrowRight,
  Briefcase,
  CalendarCheck2,
  Check,
  Copy,
  FileSpreadsheet,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '../firebase';
import { UNIVERSITY_NAME } from '../types';

export interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const HERO_WORDS = [
  'Catat',
  'absen',
  'masuk,',
  'pulang,',
  'dan',
  'aktivitas',
  'KP',
  'harian',
  'Anda.',
];

const FEATURE_ITEMS = [
  {
    icon: CalendarCheck2,
    iconClass: 'text-blue-600 dark:text-[#60A5FA]',
    title: 'Absen Harian 1-Klik',
    desc: 'Pilih WFO, WFH, atau Lapangan, catat jam masuk dan pulang otomatis, serta sematkan lokasi GPS bila perlu.',
  },
  {
    icon: Briefcase,
    iconClass: 'text-emerald-600 dark:text-[#4ADE80]',
    title: 'Pantau Target Hari & Jam KP',
    desc: 'Atur target total hari KP Anda dan lihat progres harian serta rata-rata durasi kerja.',
  },
  {
    icon: FileSpreadsheet,
    iconClass: 'text-amber-600 dark:text-[#FBBF24]',
    title: 'Logbook Rapi & Ekspor CSV',
    desc: 'Simpan catatan pekerjaan harian dan unduh berkas CSV atau cetak laporan untuk pembimbing lapangan.',
  },
  {
    icon: ShieldCheck,
    iconClass: 'text-slate-600 dark:text-slate-300',
    title: 'Privasi Khusus Diri Sendiri',
    desc: 'Seluruh catatan hanya bisa diakses dan dikelola oleh akun Google Anda sendiri.',
  },
];

export const AuthGate: React.FC<AuthGateProps> = ({ theme, onToggleTheme }) => {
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
        setErrorMsg('Browser memblokir jendela popup. Izinkan popup untuk situs ini lalu coba lagi.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(window.location.hostname);
        setErrorMsg(
          `Domain ini belum terdaftar di Authorized domains proyek Firebase "${FIREBASE_PROJECT_ID}". Tambahkan domain di bawah ini pada Firebase Console → Authentication → Settings → Authorized domains lalu coba masuk lagi.`
        );
      } else {
        setErrorMsg('Gagal masuk dengan akun Google. Silakan coba beberapa saat lagi.');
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-[#F8FAFC] flex flex-col justify-between transition-colors duration-150">
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#090D16]/90 backdrop-blur-sm px-4 sm:px-6 h-16 flex items-center sticky top-0 z-20">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-4 sm:gap-8">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-[#3B82F6]/15 text-blue-600 dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
            <span className="text-base sm:text-lg font-semibold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap">
              Absensi KP
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0"
          >
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Mode Malam — klik untuk ganti ke Mode Terang' : 'Mode Terang — klik untuk ganti ke Mode Malam'}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Malam'}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Moon className="w-4 h-4 text-[#60A5FA] shrink-0" />
                  <span className="hidden sm:inline">Mode Malam</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              )}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="h-9 sm:h-10 px-3.5 sm:px-4 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
            </motion.button>
          </motion.div>
        </div>
      </header>

      <main className="flex-1 flex items-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs sm:text-sm font-medium text-blue-600 dark:text-[#60A5FA] tracking-wide"
            >
              {UNIVERSITY_NAME}
            </motion.p>

            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight font-display text-slate-900 dark:text-white leading-[1.14]">
              {HERO_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="inline-block overflow-hidden mr-[0.26em] align-bottom"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ opacity: 0, y: '100%' }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.85,
                      delay: 0.3 + idx * 0.14,
                      ease: [0.22, 1, 0.36, 1],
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
              transition={{ duration: 0.85, delay: 1.65, ease: [0.22, 1, 0.36, 1] }}
              className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl"
            >
              Dirancang khusus untuk kebutuhan pribadi selama Kerja Praktik (KP). Rekam jam kerja
              (WFO, WFH, atau lapangan), tulis logbook harian, pantau target hari KP, dan ekspor
              laporan kapan saja.
            </motion.p>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 dark:bg-[#EF4444]/10 border border-red-200 dark:border-[#EF4444]/30 text-sm text-red-700 dark:text-[#FCA5A5] max-w-xl space-y-2.5"
              >
                <p>{errorMsg}</p>
                {unauthorizedHost && (
                  <div className="flex items-center justify-between gap-2 rounded-md bg-white dark:bg-[#090D16] border border-red-200 dark:border-slate-800 px-3 py-2 text-xs">
                    <code className="font-mono-num text-slate-800 dark:text-slate-200 truncate">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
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
              transition={{ duration: 0.85, delay: 2.0, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4 pt-1"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 h-11 text-sm font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                <span>{signingIn ? 'Membuka Akun Google...' : 'Masuk dengan Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Data tersimpan privat di akun Google Anda via Cloud Firestore.
              </span>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-xs dark:shadow-none"
          >
            <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
              Fokus Catatan KP Pribadi
            </h2>
            <div className="space-y-4 divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {FEATURE_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.75,
                      delay: 0.8 + idx * 0.22,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`flex items-start gap-3 ${idx === 0 ? 'pt-1' : 'pt-4'}`}
                  >
                    <Icon className={`w-4 h-4 ${item.iconClass} shrink-0 mt-1`} />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-transparent px-4 sm:px-6 py-4 text-xs">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-slate-700 dark:text-slate-300 font-medium tracking-wide">
            By Luthfi Alamsyah Harahap 2026
          </span>
          <span className="text-slate-500">Absensi &amp; Logbook Kerja Praktik</span>
        </div>
      </footer>
    </div>
  );
};
