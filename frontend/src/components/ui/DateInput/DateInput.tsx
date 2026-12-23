import { useRef, type ChangeEvent } from 'react';

import { FormField, type FieldProps } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';

import styles from './DateInput.module.css';

interface DateInputProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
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
  const inputRef = useRef<HTMLInputElement>(null);

  const [year, month, day] = value ? value.split('-') : [];
  const formattedValue = value ? `${day}/${month}/${year}` : '';

  const handleOpenPicker = () => {
    if (disabled) return;
    try {
      inputRef.current?.showPicker?.();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <FormField className={cn(styles.field, className)} label={label} hint={hint} error={error}>
      {(attributes) => (
        <div
          className={cn(styles.input, error && styles.invalid, disabled && styles.disabled)}
          onClick={handleOpenPicker}
        >
          <span className={cn(styles.displayText, !formattedValue && styles.placeholder)}>
            {formattedValue || placeholder}
          </span>

          <input
            {...attributes}
            ref={inputRef}
            type="date"
            min={min}
            max={max}
            value={value}
            disabled={disabled}
            onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
            className={styles.hiddenInput}
          />
        </div>
      )}
    </FormField>
  );
}
