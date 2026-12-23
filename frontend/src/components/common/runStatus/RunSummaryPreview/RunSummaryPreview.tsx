import { generatePath, Link, Navigate, useLocation } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ROUTES } from '@/config/routes';
import { getStrategyLabel } from '@/config/strategies';
import { useDatasetStore } from '@/stores';
import type { RunSummaryResponse } from '@/types';
import { formatResearchPeriod, groupDigits } from '@/utils/format';

import { RunProgress } from '../RunProgress';
import styles from './RunSummaryPreview.module.css';
import { useRunStatus } from './useRunStatus';

const STATUS_LABELS: Record<RunSummaryResponse['status'], string> = {
  pending: 'Ожидает',
  running: 'Выполняется',
  completed: 'Готово',
  failed: 'Ошибка',
};

interface RunSummaryPreviewProps {
  id: string;
  openOnCompletion?: boolean;
}

export function RunSummaryPreview({ id, openOnCompletion = false }: RunSummaryPreviewProps) {
  const { run, error, retry } = useRunStatus(id);
  const datasetName = useDatasetStore(
    (state) => state.datasets.find((item) => item.id === run?.dataset_id)?.name,
  );
  const { state } = useLocation();

  if (openOnCompletion && run?.status === 'completed') {
    return <Navigate replace state={state} to={generatePath(ROUTES.results, { id })} />;
  }

  return (
    <section className={styles.page}>
      <Link to={ROUTES.home} className={styles.link}>
        К истории запусков
      </Link>
      {error ? (
        <Card className={styles.card}>
          <p role="alert" className={styles.error}>
            {error}
          </p>
          <Button variant="secondary" onClick={retry}>
            Повторить
          </Button>
        </Card>
      ) : !run ? (
        <p role="status">Загрузка исследования...</p>
      ) : (
        <>
          <h1 className={styles.title}>{getStrategyLabel(run.strategy_name)}</h1>
          <RunProgress
            label={STATUS_LABELS[run.status]}
            percent={run.progress}
            errorMessage={
              run.status === 'failed'
                ? run.error_message || run.error_code || 'Не удалось завершить исследование'
                : undefined
            }
          />
          <Card heading="Исследование" className={styles.card}>
            <dl className={styles.details}>
              <dt>ID</dt>
              <dd>{run.id}</dd>
              <dt>Версия данных</dt>
              <dd>{datasetName || run.dataset_version}</dd>
              <dt>Период</dt>
              <dd>{formatResearchPeriod(run.period_start, run.period_end)}</dd>
              <dt>Инструменты</dt>
              <dd>{run.tickers.join(', ')}</dd>
              {run.status === 'completed' && (
                <>
                  <dt>Доходность</dt>
                  <dd>
                    {run.total_return_pct === null
                      ? '—'
                      : `${groupDigits(run.total_return_pct).replace('.', ',')}%`}
                  </dd>
                  <dt>Итоговый капитал</dt>
                  <dd>
                    {run.final_equity === null
                      ? '—'
                      : `${groupDigits(run.final_equity).replace('.', ',')} ₽`}
                  </dd>
                  <dt>Сделок</dt>
                  <dd>{run.trades_count === null ? '—' : groupDigits(run.trades_count)}</dd>
                </>
              )}
            </dl>
          </Card>
        </>
      )}
    </section>
  );
}
