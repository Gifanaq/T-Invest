import type { InputHTMLAttributes } from 'react';

import { FormField, type FieldProps } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';

import styles from './TextField.module.css';

type TextFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>;

export function TextField({ label, hint, error, className, ...inputProps }: TextFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error} className={className}>
      {(attributes) => (
        <input
          {...attributes}
          className={cn(styles.input, error && styles.invalid)}
          {...inputProps}
        />
      )}
    </FormField>
  );
}
