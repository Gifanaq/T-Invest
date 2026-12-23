import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import styles from './InfoCard.module.css';

interface InfoCardProps {
  label: string;
  value: string;
  description?: ReactNode;
  accent?: boolean;
  className?: string;
}

export function InfoCard({ label, value, description, accent = false, className }: InfoCardProps) {
  return (
    <dl className={cn(styles.card, accent && styles.accent, className)}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {description && <dd className={styles.description}>{description}</dd>}
    </dl>
  );
}
