import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck2,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  LogOut,
  Moon,
  Plus,
  Sun,
  User,
} from 'lucide-react';
import type { ActiveTab } from '../types';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userName: string;
  userEmail: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenNewAttendance: () => void;
  onSignOut: () => void;
  hasActiveSession: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'beranda', label: 'Beranda', shortLabel: 'Beranda', icon: CalendarCheck2 },
  { id: 'riwayat', label: 'Riwayat & Logbook', shortLabel: 'Riwayat', icon: ClipboardList },
  { id: 'proyek', label: 'Proyek KP', shortLabel: 'Proyek', icon: Layers },
  { id: 'rekap', label: 'Rekap & Cetak', shortLabel: 'Rekap', icon: FileSpreadsheet },
  { id: 'profil', label: 'Profil & Jadwal', shortLabel: 'Profil', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  userName,
  userEmail,
  theme,
  onToggleTheme,
  onOpenNewAttendance,
  onSignOut,
  hasActiveSession,
  children,
}) => {
  const currentItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveTimeLabel = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const liveDateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(now);

  const initials = (userName.trim().slice(0, 2) || 'KP').toUpperCase();
  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#10100F] text-[#141413] dark:text-[#F2F1EC] flex transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[244px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen overflow-y-auto bg-[#FAF9F6] dark:bg-[#141413] border-r border-[#E6E3DC] dark:border-[#2A2925] no-print">
        {/* Brand Header */}
        <div className="h-15 px-5 flex items-center justify-between border-b border-[#E6E3DC] dark:border-[#2A2925] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-7 h-7 rounded-lg bg-[#141413] dark:bg-[#F2F1EC] text-[#F7F6F3] dark:text-[#141413] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
                <path
                  d="M4.5 10.5L8.2 14.2L15.5 6.3"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[#141413] dark:text-[#F2F1EC] truncate">
              Absensi KP
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C5953] dark:text-[#A6A29A] hover:text-[#141413] dark:hover:text-[#F2F1EC] hover:bg-[#EFECE6] dark:hover:bg-[#232320] transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Navigasi utama">
          <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A867E] dark:text-[#706C65]">
            Menu Utama
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-[#141413] dark:text-[#F2F1EC] font-semibold'
                    : 'text-[#5C5953] dark:text-[#A6A29A] font-medium hover:text-[#141413] dark:hover:text-[#F2F1EC] hover:bg-[#EFECE6]/70 dark:hover:bg-[#1C1C19]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#1E1E1B] border border-[#E6E3DC] dark:border-[#2E2D29] shadow-[0_1px_2px_rgba(20,20,19,0.03)] dark:shadow-none"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#141413] dark:text-[#F2F1EC]' : 'opacity-75'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'beranda' && hasActiveSession && (
                  <span className="relative z-10 inline-flex items-center gap-1 text-[10px] font-mono-num font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Subtle Timepiece Block */}
        <div className="mx-3 mb-3 px-3.5 py-3 rounded-xl bg-[#F1EFEA] dark:bg-[#1A1A18] border border-[#E6E3DC]/80 dark:border-[#262522] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-[#5C5953] dark:text-[#A6A29A] truncate">
              {liveDateLabel}
            </p>
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                hasActiveSession
                  ? 'bg-emerald-600 dark:bg-emerald-400 animate-pulse'
                  : 'bg-[#B8B3A8] dark:bg-[#4A4842]'
              }`}
            />
          </div>
          <p className="text-lg font-semibold font-mono-num text-[#141413] dark:text-[#F2F1EC] tracking-tight mt-0.5">
            {liveTimeLabel}
          </p>
        </div>

        {/* Account Footer */}
        <div className="p-3 border-t border-[#E6E3DC] dark:border-[#2A2925] space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profil')}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#EFECE6]/80 dark:hover:bg-[#1E1E1B] transition-colors text-left min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[#141413] dark:bg-[#F2F1EC] text-[#F7F6F3] dark:text-[#141413] text-[11px] font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#141413] dark:text-[#F2F1EC] truncate">
                {userName}
              </p>
              <p className="text-[11px] text-[#8A867E] dark:text-[#706C65] truncate">
                {userEmail || 'UBP Karawang'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#5C5953] dark:text-[#A6A29A] hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 lg:h-15 bg-[#F7F6F3]/92 dark:bg-[#10100F]/92 backdrop-blur-sm border-b border-[#E6E3DC] dark:border-[#2A2925] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <span
              className="w-6 h-6 rounded-md bg-[#141413] dark:bg-[#F2F1EC] text-[#F7F6F3] dark:text-[#141413] inline-flex lg:hidden items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg viewBox="0 0 20 20" className="w-3 h-3" fill="none">
                <path
                  d="M4.5 10.5L8.2 14.2L15.5 6.3"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-xs text-[#8A867E] dark:text-[#706C65] hidden lg:inline whitespace-nowrap shrink-0">
              Absensi KP
            </span>
            <span className="text-[#CFCBC2] dark:text-[#3A3833] hidden lg:inline" aria-hidden="true">
              /
            </span>
            <span className="text-[13px] sm:text-sm font-semibold text-[#141413] dark:text-[#F2F1EC] truncate">
              {currentItem.label}
            </span>
            {hasActiveSession && (
              <span className="lg:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-num font-medium bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                Aktif
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              className="lg:hidden w-9 h-9 rounded-lg border border-[#E6E3DC] dark:border-[#2A2925] bg-white dark:bg-[#171715] inline-flex items-center justify-center text-[#5C5953] dark:text-[#A6A29A] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {(activeTab === 'beranda' || activeTab === 'riwayat') && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenNewAttendance}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 h-9 text-xs font-medium rounded-lg bg-[#141413] hover:bg-[#2A2926] dark:bg-[#F2F1EC] dark:hover:bg-[#E2E0D8] text-[#F7F6F3] dark:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Catat Manual</span>
              </motion.button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12 max-w-5xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 bg-[#FAF9F6]/96 dark:bg-[#141413]/96 backdrop-blur-md border-t border-[#E6E3DC] dark:border-[#2A2925] z-30 grid grid-cols-5 h-16 pb-[env(safe-area-inset-bottom)] no-print"
        aria-label="Navigasi seluler"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] transition-colors cursor-pointer min-w-0 ${
                isActive
                  ? 'text-[#141413] dark:text-[#F2F1EC] font-semibold'
                  : 'text-[#8A867E] dark:text-[#706C65] font-medium'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-active-line"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute top-0 inset-x-5 h-[2px] rounded-b-full bg-[#141413] dark:bg-[#F2F1EC]"
                  aria-hidden="true"
                />
              )}
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="w-full text-center truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
