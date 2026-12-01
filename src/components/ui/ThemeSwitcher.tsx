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
  { id: 'system', label: 'Ikuti Sistem', icon: Monitor },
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
      className="inline-flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-[#161616] border border-[#EAEAEA] dark:border-[#242424] shrink-0"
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
                ? 'text-[#0A0A0A] dark:text-white'
                : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-neutral-200'
            }`}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                className="absolute inset-0 rounded bg-white dark:bg-[#242424] border border-[#E5E5E5] dark:border-[#333333]"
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
