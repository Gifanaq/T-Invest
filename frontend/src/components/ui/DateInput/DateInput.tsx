import { useId, useRef, type ChangeEvent } from 'react';
import { cn } from '@/utils';

import styles from './DateInput.module.css';

interface DateInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function DateInput({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  error,
  placeholder = 'ДД/ММ/ГГГГ',
  disabled = false,
  className,
}: DateInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);

  const [year, month, day] = value ? value.split('-') : [];
  const formattedValue = value ? `${day}/${month}/${year}` : '';

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  const handleOpenPicker = () => {
    if (disabled) return;
    try {
      inputRef.current?.showPicker?.();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>

      <div
        className={cn(styles.input, error && styles.invalid, disabled && styles.disabled)}
        onClick={handleOpenPicker}
      >
        <span className={cn(styles.displayText, !formattedValue && styles.placeholder)}>
          {formattedValue || placeholder}
        </span>

        <input
          id={id}
          ref={inputRef}
          type="date"
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          className={styles.hiddenInput}
        />
      </div>

      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
