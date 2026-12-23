import { cn } from '@/utils/cn';

import { clampPercent, getFilledSegments } from './progress';
import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  /** Процент выполнения: 0–100. */
  value: number;
  /** Что отслеживается: для скринридера. */
  label: string;
  /** Число сегментов: 16 у загрузки данных, 20 у запуска (по макетам). */
  segments?: number;
  className?: string;
}

export function ProgressBar({ value, label, segments = 20, className }: ProgressBarProps) {
  const percent = clampPercent(value);
  const filled = getFilledSegments(percent, segments);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className={cn(styles.track, className)}
    >
      {Array.from({ length: segments }, (_, index) => (
        <span key={index} className={cn(styles.segment, index < filled && styles.filled)} />
      ))}
    </div>
  );
}
