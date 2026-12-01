import React from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck2,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  LogOut,
  Settings,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { getUserInitials, type ActiveTab, type ThemeMode } from '@/types';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userName: string;
  theme: ThemeMode;
  onSelectTheme: (mode: ThemeMode) => void;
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
  { id: 'rekap', label: 'Rekap & Laporan', shortLabel: 'Rekap', icon: FileSpreadsheet },
  { id: 'profil', label: 'Pengaturan', shortLabel: 'Pengaturan', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  userName,
  theme,
  onSelectTheme,
  onSignOut,
  hasActiveSession,
  children,
}) => {
  const currentItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const initials = getUserInitials(userName);

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] no-print">
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-[var(--border-subtle)] shrink-0">
          <BrandLogo className="w-7 h-7" />
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
            Presensi KP
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full h-9 flex items-center justify-between gap-2.5 px-3 rounded-md text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-[var(--nav-active-text)] font-medium'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                    className="absolute inset-0 rounded-md bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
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
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profil')}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-[var(--bg-hover)] transition-colors text-left min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--avatar-bg)] text-[var(--avatar-text)] text-xs font-semibold tracking-tight flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                {userName}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">UBP Karawang</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-8 flex items-center gap-2.5 px-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 w-full max-w-full">
        {/* Clean Top Bar */}
        <header className="h-14 bg-[var(--bg-canvas)]/92 backdrop-blur-sm border-b border-[var(--border-subtle)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="w-6 h-6 lg:hidden shrink-0" />
            <span className="text-xs text-[var(--text-muted)] hidden lg:inline whitespace-nowrap">
              Presensi KP
            </span>
            <span className="text-[var(--border-input)] hidden lg:inline">/</span>
            <span className="text-sm font-medium text-[var(--text-primary)] truncate">
              <span className="sm:hidden">{currentItem.shortLabel}</span>
              <span className="hidden sm:inline">{currentItem.label}</span>
            </span>
            {hasActiveSession && (
              <span className="lg:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-num text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Aktif
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher
              value={theme}
              onChange={onSelectTheme}
              layoutId="app-topbar-theme-pill"
            />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10 max-w-5xl w-full min-w-0 mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 bg-[var(--bg-sidebar)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] z-30 pb-[env(safe-area-inset-bottom)] no-print"
        aria-label="Navigasi seluler"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 h-16 px-1 sm:px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] sm:text-[11px] transition-colors cursor-pointer min-w-0 ${
                  isActive
                    ? 'text-[var(--nav-active-text)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-active-line"
                    transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                    className="absolute top-0 inset-x-4 sm:inset-x-6 h-[2px] bg-[var(--nav-active-text)]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                <span className="w-full text-center truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
