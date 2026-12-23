import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import styles from './Card.module.css';

interface CardProps {
  as?: 'section' | 'aside' | 'div';
  className?: string;
  heading?: string;
  meta?: ReactNode;
  children: ReactNode;
}

export function Card({ as: Root = 'div', className, heading, meta, children }: CardProps) {
  return (
    <Root className={cn(styles.card, className)}>
      {heading && (
        <div className={styles.header}>
          <h2>{heading}</h2>
          {meta}
        </div>
      )}
      {children}
    </Root>
  );
}
