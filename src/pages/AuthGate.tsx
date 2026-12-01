import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import { CalendarCheck2, Check, Copy, Lock, Moon, Sun } from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '@/lib/firebase';
import { UNIVERSITY_NAME } from '@/types';

export interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const HERO_SEGMENTS: { text: string; italic?: boolean }[] = [
  { text: 'Catatan' },
  { text: 'hadir' },
  { text: '&' },
  { text: 'logbook', italic: true },
  { text: 'KP', italic: true },
  { text: 'yang' },
  { text: 'rapi' },
  { text: 'setiap' },
  { text: 'hari.' },
];

const SAMPLE_ENTRIES = [
  {
    day: '#14',
    date: 'Selasa, 01 Des',
    mode: 'WFO',
    time: '07:30 – 16:30',
    note: 'Integrasi REST API autentikasi & pengujian role akses',
  },
  {
    day: '#13',
    date: 'Senin, 30 Nov',
    mode: 'WFO',
    time: '07:00 – 16:00',
    note: 'Review struktur tabel database dan validasi form input',
  },
  {
    day: '#12',
    date: 'Jumat, 27 Nov',
    mode: 'WFH',
    time: '07:00 – 16:00',
    note: 'Dokumentasi progres mingguan & ekspor rekap logbook',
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
  const liveClock = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <div className="min-h-screen bg-[#F6F5F0] dark:bg-[#0D0D0C] text-[#171614] dark:text-[#F2F1EC] flex flex-col justify-between transition-colors duration-150">
      {/* Minimal Top Bar */}
      <header className="border-b border-[#E6E3DA] dark:border-[#22211E] bg-[#F6F5F0]/85 dark:bg-[#0D0D0C]/85 backdrop-blur-md px-5 sm:px-8 h-16 flex items-center sticky top-0 z-20">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#171614] dark:bg-[#F2F1EC] text-[#F6F5F0] dark:text-[#141413] flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-3.5 h-3.5" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-[#171614] dark:text-[#F2F1EC]">
              Absensi KP
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border border-[#E5E2D9] dark:border-[#262522] bg-white dark:bg-[#161614] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'Terang' : 'Gelap'}</span>
            </button>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="h-9 px-3.5 text-xs font-medium rounded-lg bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] transition-colors cursor-pointer"
            >
              {signingIn ? 'Menghubungkan...' : 'Masuk'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Editorial Split */}
      <main className="flex-1 flex items-center px-5 sm:px-8 py-12 sm:py-16 bg-paper-grid">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
        >
          {/* Left: Editorial Copy & Auth Action */}
          <div className="lg:col-span-6 space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#0F766E] dark:text-[#2DD4BF]"
            >
              {UNIVERSITY_NAME}
            </motion.p>

            <h1 className="text-4xl sm:text-[46px] font-semibold tracking-[-0.03em] text-[#171614] dark:text-[#F2F1EC] leading-[1.08]">
              {HERO_SEGMENTS.map((seg, idx) => (
                <span
                  key={`${seg.text}-${idx}`}
                  className="inline-block overflow-hidden mr-[0.24em] pb-[0.08em] -mb-[0.08em] align-bottom"
                >
                  <motion.span
                    className={`inline-block ${
                      seg.italic ? 'font-editorial italic font-normal text-[1.12em]' : ''
                    }`}
                    initial={{ opacity: 0, y: '100%' }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.52,
                      delay: 0.08 + idx * 0.045,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {seg.text}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="text-[15px] text-[#57534E] dark:text-[#A19E95] leading-relaxed max-w-md"
            >
              Satu ruang kerja pribadi untuk jam masuk, jadwal kerja, catatan proyek KP, dan cetak
              laporan resmi. Setiap akun Google memiliki data sendiri yang terpisah.
            </motion.p>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-xs sm:text-sm text-rose-700 dark:text-rose-300 space-y-2.5 max-w-md"
              >
                <p>{errorMsg}</p>
                {unauthorizedHost && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#161614] border border-rose-200 dark:border-[#2A2926] px-3 py-2 text-xs">
                    <code className="font-mono-num text-[#171614] dark:text-[#F2F1EC] truncate">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] font-medium whitespace-nowrap shrink-0 cursor-pointer"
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="pt-1 space-y-3"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-5 h-11 text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors cursor-pointer"
              >
                <GoogleMark />
                <span>{signingIn ? 'Membuka Akun Google...' : 'Lanjutkan dengan Google'}</span>
              </motion.button>

              <p className="flex items-center gap-1.5 text-xs text-[#8A847C] dark:text-[#78746C]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Privat per akun Google · Tersinkron via Cloud Firestore</span>
              </p>
            </motion.div>

            {/* Clean Hairline Spec Strip */}
            <div className="pt-5 border-t border-[#E6E3DA] dark:border-[#22211E] grid grid-cols-3 gap-4 max-w-md text-xs">
              <div>
                <p className="font-semibold text-[#171614] dark:text-[#F2F1EC]">Jadwal Sendiri</p>
                <p className="text-[#8A847C] dark:text-[#78746C] mt-0.5">Atur per hari</p>
              </div>
              <div>
                <p className="font-semibold text-[#171614] dark:text-[#F2F1EC]">Proyek Mandiri</p>
                <p className="text-[#8A847C] dark:text-[#78746C] mt-0.5">Stack &amp; RBAC</p>
              </div>
              <div>
                <p className="font-semibold text-[#171614] dark:text-[#F2F1EC]">Siap Cetak</p>
                <p className="text-[#8A847C] dark:text-[#78746C] mt-0.5">CSV &amp; PDF A4</p>
              </div>
            </div>
          </div>

          {/* Right: Tactile Ledger Preview Card */}
          <div className="lg:col-span-6">
            <div className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl shadow-[0_12px_40px_rgba(23,22,20,0.06)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45)] overflow-hidden">
              {/* Preview Header */}
              <div className="px-5 py-4 border-b border-[#EFECE4] dark:border-[#22211E] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#8A847C] dark:text-[#78746C]">
                    Pratinjau Logbook
                  </p>
                  <p className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC] mt-0.5">
                    Catatan Kehadiran Harian
                  </p>
                </div>
                <span className="font-mono-num text-sm font-medium text-[#171614] dark:text-[#F2F1EC] px-2.5 py-1 rounded-lg bg-[#F6F5F0] dark:bg-[#1E1E1B] border border-[#E6E3DA] dark:border-[#2A2926]">
                  {liveClock}
                </span>
              </div>

              {/* Preview Progress Row */}
              <div className="px-5 py-3.5 bg-[#FAF9F6] dark:bg-[#121210] border-b border-[#EFECE4] dark:border-[#22211E] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#57534E] dark:text-[#A19E95]">Progres Target KP</span>
                  <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC]">
                    14 / 60 hari
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E6E3DA] dark:bg-[#262522] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 0.24 }}
                    transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]"
                  />
                </div>
              </div>

              {/* Preview Ledger Rows */}
              <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E]">
                {SAMPLE_ENTRIES.map((row, idx) => (
                  <motion.div
                    key={row.day}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: 0.25 + idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="px-5 py-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] shrink-0" />
                        <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC]">
                          {row.day}
                        </span>
                        <span className="text-[#57534E] dark:text-[#A19E95] truncate">
                          {row.date} · {row.mode}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#57534E] dark:text-[#A19E95] whitespace-nowrap">
                        {row.time}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] dark:text-[#9C988F] pl-3.5 line-clamp-1">
                      {row.note}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E6E3DA] dark:border-[#22211E] px-5 sm:px-8 py-4 text-xs">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[#8A847C] dark:text-[#78746C]">
          <span className="font-medium text-[#57534E] dark:text-[#A19E95]">
            By Luthfi Alamsyah Harahap · 2026
          </span>
          <span>Absensi &amp; Logbook Kerja Praktik</span>
        </div>
      </footer>
    </div>
  );
};
