import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import { Check, Copy, Moon, Sun } from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '@/lib/firebase';
import { UNIVERSITY_NAME } from '@/types';

export interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const HEADLINE_WORDS = ['Masuk', 'ke', 'Absensi', 'KP'];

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

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#EDEDED] flex flex-col justify-between">
      {/* Minimal Header */}
      <header className="h-14 px-5 sm:px-6 flex items-center justify-between border-b border-[#EAEAEA] dark:border-[#1F1F1F]">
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

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Mode terang' : 'Mode gelap'}
          className="w-8 h-8 rounded-md border border-[#EAEAEA] dark:border-[#242424] bg-white dark:bg-[#111111] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </header>

      {/* Focused Centered Auth Box */}
      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[360px] space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#0A0A0A] dark:text-white">
              {HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="inline-block overflow-hidden mr-[0.25em] last:mr-0 align-bottom"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ opacity: 0, y: '100%' }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: 0.05 + idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm text-neutral-500 dark:text-neutral-400"
            >
              {UNIVERSITY_NAME}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-4"
          >
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300 space-y-2"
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

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2.5 text-sm font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <GoogleMark />
              <span>{signingIn ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}</span>
            </motion.button>

            <p className="text-[11px] text-center text-neutral-500 dark:text-neutral-500 leading-relaxed">
              Setiap akun Google memiliki data absensi, jadwal masuk, dan proyek KP terpisah.
            </p>
          </motion.div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="h-12 px-5 sm:px-6 border-t border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-between text-xs text-neutral-500">
        <span>By Luthfi Alamsyah Harahap · 2026</span>
        <span className="hidden sm:inline">Absensi &amp; Logbook KP</span>
      </footer>
    </div>
  );
};
