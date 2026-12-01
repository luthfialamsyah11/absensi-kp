import React from 'react';

interface DateTimeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type: 'date' | 'time';
  heightClass?: string;
  wrapperClassName?: string;
}

/**
 * iOS Safari-safe wrapper for native <input type="date" | "time">.
 * WebKit ignores width/box-sizing on native date/time inputs and lets their
 * right border overflow containers; putting the border & overflow-hidden on
 * a regular flex <div> guarantees pixel-perfect borders on iPhone, iPad,
 * Android, and Desktop.
 */
export const DateTimeInput: React.FC<DateTimeInputProps> = ({
  type,
  heightClass = 'h-10 sm:h-9',
  wrapperClassName = '',
  className = '',
  ...props
}) => {
  return (
    <div
      className={`w-full min-w-0 max-w-full ${heightClass} overflow-hidden rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] focus-within:border-[var(--progress-fill)] transition-colors flex items-center ${wrapperClassName}`}
    >
      <input
        type={type}
        {...props}
        className={`block w-full min-w-0 max-w-full h-full px-3 bg-transparent border-0 outline-none text-sm font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)] appearance-none [-webkit-appearance:none] ${className}`}
      />
    </div>
  );
};
