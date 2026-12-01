import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck2,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  LogOut,
  Plus,
  User,
} from 'lucide-react';
import type { ActiveTab } from '../types';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userName: string;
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
  { id: 'beranda', label: 'Beranda Absen', shortLabel: 'Beranda', icon: CalendarCheck2 },
  { id: 'riwayat', label: 'Riwayat & Logbook', shortLabel: 'Riwayat', icon: ClipboardList },
  { id: 'proyek', label: 'Proyek KP', shortLabel: 'Proyek', icon: Layers },
  { id: 'rekap', label: 'Rekap KP', shortLabel: 'Rekap', icon: FileSpreadsheet },
  { id: 'profil', label: 'Profil', shortLabel: 'Profil', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  userName,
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
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(now);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-[#F8FAFC] flex transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen overflow-y-auto bg-white dark:bg-[#0D1320] border-r border-slate-200 dark:border-slate-800/80 no-print">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-[#3B82F6]/15 text-blue-600 dark:text-[#60A5FA] flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
          <span className="text-base font-semibold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap">
            Absensi KP
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-[#60A5FA]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-blue-50 dark:bg-[#3B82F6]/15"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'beranda' && hasActiveSession && (
                  <span className="relative z-10 text-[11px] font-mono-num text-emerald-600 dark:text-[#4ADE80] shrink-0">
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800/80 shrink-0 bg-slate-50/80 dark:bg-[#0B111E]/60">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{liveDateLabel}</p>
          <p className="text-xl font-semibold font-mono-num text-slate-900 dark:text-white tracking-tight mt-0.5">
            {liveTimeLabel}
          </p>
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-1.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-[#3B82F6]/15 text-blue-600 dark:text-[#60A5FA] text-xs font-semibold flex items-center justify-center shrink-0">
              {(userName.trim()[0] || 'K').toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                {userName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                UBP Karawang
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#EF4444]/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 sm:h-16 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-8 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-sm">
            <span className="font-semibold font-display text-slate-900 dark:text-white lg:hidden whitespace-nowrap shrink-0">
              Absensi KP
            </span>
            <span className="text-slate-400 dark:text-slate-500 lg:hidden" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-100 truncate sm:hidden">
              {currentItem.shortLabel}
            </span>
            <span className="text-slate-500 dark:text-slate-400 hidden lg:inline whitespace-nowrap shrink-0">
              Absensi KP
            </span>
            <span className="text-slate-300 dark:text-slate-600 hidden lg:inline" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-100 truncate hidden sm:inline">
              {currentItem.label}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className={`text-xs text-slate-600 dark:text-slate-300 truncate max-w-[125px] sm:max-w-[240px] ${
                activeTab === 'beranda' ? 'hidden sm:inline' : 'inline'
              }`}
            >
              {userName}
            </span>
            {activeTab === 'beranda' && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenNewAttendance}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 h-9 sm:h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Catat Absen</span>
              </motion.button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-white/95 dark:bg-[#0D1320]/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800/90 z-30 grid grid-cols-5 no-print"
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
              className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors cursor-pointer min-w-0 ${
                isActive
                  ? 'text-blue-600 dark:text-[#60A5FA]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-active-line"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  className="absolute top-0 inset-x-3 h-0.5 bg-blue-600 dark:bg-[#3B82F6]"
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
