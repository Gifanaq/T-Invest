import { Card } from '@/components/ui/Card';
import type { RunLogEntry } from '@/types';
import { cn } from '@/utils/cn';

import styles from './RunLog.module.css';

interface RunLogProps {
  entries: RunLogEntry[];
  title?: string;
  className?: string;
}

export function RunLog({ entries, title = 'Журнал', className }: RunLogProps) {
  return (
    <Card as="section" heading={title} className={cn(styles.card, className)}>
      <div className={styles.console} role="log" aria-live="polite" aria-label={title}>
        {entries.length === 0 ? (
          <p className={styles.empty}>Записей пока нет</p>
        ) : (
          <ul className={styles.list}>
            {entries.map((entry) => (
              <li
                key={entry.id}
                className={cn(styles.row, entry.level && styles[`level_${entry.level}`])}
              >
                <span className={styles.timestamp}>{entry.timestamp}</span>
                <span className={styles.message}>{entry.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
