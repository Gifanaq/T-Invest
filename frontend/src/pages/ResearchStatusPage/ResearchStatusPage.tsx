import { useEffect, useState } from 'react';
import { Link, generatePath, useParams } from 'react-router';

import { RunLog } from '@/components/common/RunLog';
import { RunProgress } from '@/components/common/RunProgress';
import { RunStages } from '@/components/common/RunStages';
import { RunSummaryPreview } from '@/components/common/RunSummaryPreview';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/config/routes';
import { NotFoundPage } from '@/pages/NotFoundPage';
import type { ResearchRunState, ResearchRunStatus } from '@/types';
import { cn, getResearchRun, isBackendRunId, saveResearchRun } from '@/utils';

import styles from './ResearchStatusPage.module.css';

const STATUS_LABEL: Record<ResearchRunStatus, string> = {
  running: 'Выполняется',
  completed: 'Готово',
  failed: 'Ошибка',
};

function formatClock(date: Date): string {
  return date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function advanceSimulatedRun(run: ResearchRunState, step: number): ResearchRunState {
  const now = formatClock(new Date());
  const totalDays = run.totalDays ?? 752;
  const instrumentsCount = run.instruments?.length ?? 3;
  const firstTicker = run.instruments?.[0] ?? 'SBER';
  const midDay = Math.max(1, Math.round(totalDays * 0.55));

  if (step === 1) {
    return {
      ...run,
      progressLabel: 'Загрузка данных',
      progressPercent: 25,
      stages: run.stages.map((stage) => {
        if (stage.id === 'validate') return { ...stage, status: 'done', detail: 'готово' };
        if (stage.id === 'load') return { ...stage, status: 'active', detail: run.dataVersion };
        return stage;
      }),
      logs: [
        ...run.logs,
        {
          id: `${run.id}-s1`,
          timestamp: now,
          message: 'Параметры проверены',
          level: 'info',
        },
      ],
    };
  }

  if (step === 2) {
    return {
      ...run,
      progressLabel: 'Симуляция торговли',
      progressPercent: 55,
      stages: run.stages.map((stage) => {
        if (stage.id === 'validate' || stage.id === 'load') {
          return { ...stage, status: 'done', detail: 'готово' };
        }
        if (stage.id === 'simulate') {
          return { ...stage, status: 'active', detail: `день ${midDay} из ${totalDays}` };
        }
        return stage;
      }),
      logs: [
        ...run.logs,
        {
          id: `${run.id}-s2`,
          timestamp: now,
          message: `Данные ${run.dataVersion} загружены, ${instrumentsCount} инстр.`,
          level: 'info',
        },
        {
          id: `${run.id}-s2b`,
          timestamp: now,
          message: `Покупка ${firstTicker}: исполнено 80 из 120, остаток отменён в конце дня`,
          level: 'warn',
        },
      ],
    };
  }

  if (step === 3) {
    return {
      ...run,
      progressLabel: 'Расчёт метрик',
      progressPercent: 85,
      stages: run.stages.map((stage) => {
        if (stage.id === 'validate' || stage.id === 'load' || stage.id === 'simulate') {
          return { ...stage, status: 'done', detail: 'готово' };
        }
        if (stage.id === 'metrics') {
          return { ...stage, status: 'active', detail: '5 метрик' };
        }
        return stage;
      }),
      logs: [
        ...run.logs,
        {
          id: `${run.id}-s3`,
          timestamp: now,
          message: `Симуляция завершена (${totalDays} торговых дней)`,
          level: 'info',
        },
      ],
    };
  }

  return {
    ...run,
    status: 'completed',
    progressLabel: 'Исследование завершено',
    progressPercent: 100,
    isSimulated: false,
    stages: run.stages.map((stage) => ({
      ...stage,
      status: 'done',
      detail: 'готово',
    })),
    logs: [
      ...run.logs,
      {
        id: `${run.id}-s4`,
        timestamp: now,
        message: 'Рассчитаны 5 обязательных метрик и сформирован паспорт запуска',
        level: 'success',
      },
    ],
  };
}

export function ResearchStatusPage() {
  const { id } = useParams();
  const [run, setRun] = useState<ResearchRunState | undefined>(() =>
    id ? getResearchRun(id) : undefined,
  );
  const [previousId, setPreviousId] = useState(id);

  if (previousId !== id) {
    setPreviousId(id);
    setRun(id ? getResearchRun(id) : undefined);
  }

  const shouldSimulate = Boolean(run?.isSimulated && run.status === 'running');

  useEffect(() => {
    if (!shouldSimulate) return;

    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      setRun((current) => {
        if (!current || !current.isSimulated) return current;
        const next = advanceSimulatedRun(current, step);
        saveResearchRun(next);
        return next;
      });
      if (step >= 4) {
        window.clearInterval(timer);
      }
    }, 900);

    return () => window.clearInterval(timer);
  }, [shouldSimulate, id]);

  if (!run) {
    return isBackendRunId(id) ? <RunSummaryPreview id={id} /> : <NotFoundPage />;
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.runId}>{run.id}</span>
          <h1 className={styles.title}>{run.title}</h1>
          <p className={styles.meta}>
            {run.period} · {run.dataVersion} · seed {groupDigits(run.seed)}
          </p>
        </div>

        <span className={cn(styles.statusBadge, styles[`status_${run.status}`])}>
          {STATUS_LABEL[run.status]}
        </span>
      </header>

      <RunProgress
        label={run.progressLabel}
        percent={run.progressPercent}
        simulationTimestamp={run.simulationTimestamp}
        errorMessage={run.errorMessage}
      />

      <RunStages stages={run.stages} />

      <RunLog entries={run.logs} />

      {run.resultId && (
        <div className={styles.actions}>
          <Link
            to={generatePath(ROUTES.results, { id: run.resultId })}
            className={styles.linkReset}
          >
            <Button raised>Открыть отчёт</Button>
          </Link>
        </div>
      )}
    </section>
  );
}
import { groupDigits } from '@/utils/groupDigits';
