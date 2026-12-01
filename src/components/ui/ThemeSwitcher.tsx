import React from 'react';
import { motion } from 'motion/react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '@/types';

interface ThemeSwitcherProps {
  value: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  layoutId?: string;
}

const OPTIONS: {
  id: ThemeMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'light', label: 'Mode Terang', icon: Sun },
  { id: 'system', label: 'Mode Sistem', icon: Monitor },
  { id: 'dark', label: 'Mode Gelap', icon: Moon },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  value,
  onChange,
  layoutId = 'theme-pill',
}) => {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih tema tampilan"
      className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-main)] shrink-0"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const selected = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => onChange(opt.id)}
            className={`relative w-7 h-7 rounded inline-flex items-center justify-center transition-colors cursor-pointer ${
              selected
                ? 'text-[var(--nav-active-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                className="absolute inset-0 rounded bg-[var(--bg-surface)] border border-[var(--border-input)]"
                aria-hidden="true"
              />
            )}
            <Icon className="relative z-10 w-3.5 h-3.5" />
          </button>
        );
      })}
    </div>
  );
};
