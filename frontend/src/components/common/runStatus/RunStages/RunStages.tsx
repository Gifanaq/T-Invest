import { Card } from '@/components/ui/Card';
import type { RunStage, RunStageStatus } from '@/types';
import { cn } from '@/utils/cn';

import styles from './RunStages.module.css';

interface RunStagesProps {
  stages: RunStage[];
  title?: string;
  className?: string;
}

const STATUS_ARIA_LABEL: Record<RunStageStatus, string> = {
  done: 'Завершено',
  active: 'Выполняется',
  pending: 'Ожидает',
  failed: 'Ошибка',
};

function StageIcon({ status }: { status: RunStageStatus }) {
  return (
    <span
      className={cn(styles.icon, styles[`icon_${status}`])}
      aria-label={STATUS_ARIA_LABEL[status]}
      role="img"
    >
      {status === 'done' && (
        <svg
          width="12"
          height="10"
          viewBox="0 0 6 5"
          fill="currentColor"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          <path d="M5 0h1v1H5zM4 1h1v1H4zM3 2h1v1H3zM2 3h1v1H2zM1 3h1v1H1zM0 2h1v1H0z" />
        </svg>
      )}
      {status === 'active' && <span className={styles.activeDot} aria-hidden="true" />}
      {status === 'failed' && (
        <svg
          width="10"
          height="10"
          viewBox="0 0 5 5"
          fill="currentColor"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          <path d="M0 0h1v1H0zM4 0h1v1H4zM1 1h1v1H1zM3 1h1v1H3zM2 2h1v1H2zM1 3h1v1H1zM3 3h1v1H3zM0 4h1v1H0zM4 4h1v1H4z" />
        </svg>
      )}
    </span>
  );
}

export function RunStages({ stages, title = 'Стадии', className }: RunStagesProps) {
  return (
    <Card as="section" heading={title} className={cn(styles.card, className)}>
      <ol className={styles.list}>
        {stages.map((stage) => (
          <li key={stage.id} className={cn(styles.item, styles[stage.status])}>
            <span className={styles.left}>
              <StageIcon status={stage.status} />
              <span className={styles.label}>{stage.label}</span>
            </span>
            {stage.detail && <span className={styles.detail}>{stage.detail}</span>}
          </li>
        ))}
      </ol>
    </Card>
  );
}
