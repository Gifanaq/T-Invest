import { ProgressBar, clampPercent } from '@/components/ui/ProgressBar';
import { cn } from '@/utils/cn';

import styles from './DataLoadProgress.module.css';

interface DataLoadProgressProps {
  /** Загружаемая версия, например moex-v13. */
  versionName: string;
  /** Процент выполнения: 0–100. */
  percent: number;
  /** Что грузится сейчас, например «GMKN · 2023 — 3 из 5 инструментов». */
  details?: string;
  className?: string;
}

export function DataLoadProgress({
  versionName,
  percent,
  details,
  className,
}: DataLoadProgressProps) {
  const title = `Загрузка ${versionName}`;

  return (
    <div className={cn(styles.panel, className)}>
      <div className={styles.header}>
        <span>{title}</span>
        <span>{Math.round(clampPercent(percent))}%</span>
      </div>
      <ProgressBar value={percent} label={title} segments={16} />
      {details && <p className={styles.details}>{details}</p>}
    </div>
  );
}
