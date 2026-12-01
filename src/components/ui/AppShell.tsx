import React from 'react';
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
import type { ActiveTab } from '@/types';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userName: string;
  userEmail: string;
  userPhotoUrl?: string | null;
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
  { id: 'riwayat', label: 'Riwayat', shortLabel: 'Riwayat', icon: ClipboardList },
  { id: 'proyek', label: 'Proyek KP', shortLabel: 'Proyek', icon: Layers },
  { id: 'rekap', label: 'Rekap', shortLabel: 'Rekap', icon: FileSpreadsheet },
  { id: 'profil', label: 'Pengaturan', shortLabel: 'Profil', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  userName,
  userEmail,
  userPhotoUrl,
  theme,
  onToggleTheme,
  onOpenNewAttendance,
  onSignOut,
  hasActiveSession,
  children,
}) => {
  const currentItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const initials = (userName.trim().slice(0, 2) || 'KP').toUpperCase();
  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#EDEDED] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[232px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#0D0D0D] border-r border-[#EAEAEA] dark:border-[#1F1F1F] no-print">
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#EAEAEA] dark:border-[#1F1F1F] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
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
            <span className="text-sm font-semibold tracking-tight truncate">Absensi KP</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Mode terang' : 'Mode gelap'}
            aria-label={isDark ? 'Mode terang' : 'Mode gelap'}
            className="w-7 h-7 rounded-md inline-flex items-center justify-center text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1A1A1A] transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full h-9 flex items-center justify-between gap-2 px-2.5 rounded-md text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-[#0A0A0A] dark:text-white font-medium'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#0A0A0A] dark:hover:text-white hover:bg-neutral-100/70 dark:hover:bg-[#151515]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                    className="absolute inset-0 rounded-md bg-neutral-100 dark:bg-[#191919] border border-[#E5E5E5] dark:border-[#262626]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'beranda' && hasActiveSession && (
                  <span className="relative z-10 inline-flex items-center gap-1 text-[10px] font-mono-num text-emerald-600 dark:text-emerald-400 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Account Footer */}
        <div className="p-2.5 border-t border-[#EAEAEA] dark:border-[#1F1F1F] space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profil')}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-[#161616] transition-colors text-left min-w-0 cursor-pointer"
          >
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-[#EAEAEA] dark:border-[#2A2A2A] shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-neutral-200 dark:bg-[#222222] text-[#0A0A0A] dark:text-white text-[11px] font-medium flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#0A0A0A] dark:text-[#EDEDED] truncate">
                {userName}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">{userEmail}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-8 flex items-center gap-2 px-2.5 text-xs text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-[#FAFAFA]/90 dark:bg-[#0A0A0A]/90 backdrop-blur-sm border-b border-[#EAEAEA] dark:border-[#1F1F1F] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <span
              className="w-6 h-6 rounded-md bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] inline-flex lg:hidden items-center justify-center shrink-0"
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
            <span className="text-xs text-neutral-500 hidden lg:inline">Absensi KP</span>
            <span className="text-neutral-300 dark:text-neutral-700 hidden lg:inline">/</span>
            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white truncate">
              {currentItem.label}
            </span>
            {hasActiveSession && (
              <span className="lg:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-num text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Aktif
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Mode terang' : 'Mode gelap'}
              className="lg:hidden w-8 h-8 rounded-md border border-[#EAEAEA] dark:border-[#242424] bg-white dark:bg-[#111111] inline-flex items-center justify-center text-neutral-600 dark:text-neutral-400 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {(activeTab === 'beranda' || activeTab === 'riwayat') && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenNewAttendance}
                className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Catat Manual</span>
              </motion.button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-5xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 dark:bg-[#0D0D0D]/95 backdrop-blur-md border-t border-[#EAEAEA] dark:border-[#1F1F1F] z-30 grid grid-cols-5 h-15 pb-[env(safe-area-inset-bottom)] no-print"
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
                  ? 'text-[#0A0A0A] dark:text-white font-medium'
                  : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-neutral-300'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-active-line"
                  transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                  className="absolute top-0 inset-x-5 h-[2px] bg-[#0A0A0A] dark:bg-white"
                  aria-hidden="true"
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="w-full text-center truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
