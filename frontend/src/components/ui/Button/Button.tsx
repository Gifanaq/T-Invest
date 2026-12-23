import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/utils/cn';

import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  raised?: boolean;
  variant?: ButtonVariant;
}

export function Button({
  variant = 'primary',
  raised = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(styles.button, styles[variant], raised && styles.raised, className)}
      {...props}
    />
  );
}
