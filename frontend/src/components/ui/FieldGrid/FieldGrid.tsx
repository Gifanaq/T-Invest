import type { PropsWithChildren } from 'react';

import { cn } from '@/utils/cn';

import styles from './FieldGrid.module.css';

export function FieldGrid({ className, children }: PropsWithChildren<{ className?: string }>) {
  return <div className={cn(styles.fields, className)}>{children}</div>;
}
