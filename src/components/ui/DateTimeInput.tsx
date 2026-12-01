import React, { useRef } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { formatDateID } from '@/types';

interface DateTimeInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type: 'date' | 'time';
  heightClass?: string;
  wrapperClassName?: string;
  emptyLabel?: string;
}

/**
 * Cross-platform Date & Time input that renders a uniform, pixel-perfect UI
 * across iPhone Safari, iPadOS, Android Chrome, and Desktop while delegating
 * interaction directly to the native <input type="date" | "time"> picker.
 */
export const DateTimeInput: React.FC<DateTimeInputProps> = ({
  type,
  value,
  heightClass = 'h-10 sm:h-9',
  wrapperClassName = '',
  className = '',
  emptyLabel,
  id,
  disabled,
  ...props
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const strValue = typeof value === 'string' ? value : '';

  const displayText =
    type === 'date'
      ? strValue
        ? formatDateID(strValue)
        : emptyLabel || 'Pilih tanggal'
      : strValue
        ? strValue.slice(0, 5)
        : emptyLabel || '--:--';

  const hasValue = Boolean(strValue);

  const handleContainerClick = () => {
    const el = inputRef.current;
    if (!el || disabled) return;
    // Desktop browsers supporting showPicker() open the native picker on click anywhere
    const pickerEl = el as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerEl.showPicker === 'function') {
      try {
        pickerEl.showPicker();
      } catch {
        el.focus();
      }
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className={`relative w-full min-w-0 max-w-full ${heightClass} rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] focus-within:border-[var(--progress-fill)] transition-colors flex items-center justify-between gap-2 px-3 overflow-hidden select-none ${
        disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
      } ${wrapperClassName}`}
    >
      <span
        aria-hidden="true"
        className={`text-sm font-mono-num truncate leading-none ${
          hasValue ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
        }`}
      >
        {displayText}
      </span>

      {type === 'date' ? (
        <Calendar
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 pointer-events-none"
        />
      ) : (
        <Clock
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 pointer-events-none"
        />
      )}

      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        disabled={disabled}
        {...props}
        className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer m-0 p-0 border-0 ${className}`}
      />
    </div>
  );
};
