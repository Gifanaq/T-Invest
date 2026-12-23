import { Card } from '@/components/ui/Card';
import { ProgressBar, clampPercent } from '@/components/ui/ProgressBar';
import { cn } from '@/utils/cn';

import styles from './RunProgress.module.css';

interface RunProgressProps {
  label: string;
  percent: number;
  simulationTimestamp?: string;
  errorMessage?: string;
  className?: string;
}

export function RunProgress({
  label,
  percent,
  simulationTimestamp,
  errorMessage,
  className,
}: RunProgressProps) {
  const safePercent = Math.round(clampPercent(percent));

  return (
    <Card as="section" className={cn(styles.card, className)}>
      <div className={styles.header}>
        <h2 className={styles.label}>{label}</h2>
        <span className={styles.percent}>{safePercent}%</span>
      </div>

      <ProgressBar value={safePercent} label={label} segments={20} className={styles.bar} />

      {simulationTimestamp && (
        <p className={styles.timestamp}>Дата в симуляции: {simulationTimestamp}</p>
      )}

      {errorMessage && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}
    </Card>
  );
}
