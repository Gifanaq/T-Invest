import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ROUTES } from '@/config/routes';
import { getRunSummary } from '@/services/api';
import type { RunSummaryResponse } from '@/types';

import styles from './RunSummaryPreview.module.css';

const STATUS_LABELS: Record<RunSummaryResponse['status'], string> = {
  pending: 'Ожидает',
  running: 'Выполняется',
  completed: 'Готово',
  failed: 'Ошибка',
};

const STRATEGY_LABELS: Record<RunSummaryResponse['strategy_name'], string> = {
  buy_and_hold: 'Buy & Hold',
  ma_crossover: 'MA Crossover',
  mean_reversion: 'Mean Reversion',
};

interface ResponseState {
  key: string;
  run: RunSummaryResponse | null;
  error: string | null;
}

export function RunSummaryPreview({ id }: { id: string }) {
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<ResponseState | null>(null);
  const key = `${id}:${retry}`;
  const current = response?.key === key ? response : null;

  useEffect(() => {
    const controller = new AbortController();
    void getRunSummary(id, controller.signal)
      .then((run) => {
        if (!controller.signal.aborted) setResponse({ key, run, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResponse({
            key,
            run: null,
            error: error instanceof Error ? error.message : 'Не удалось получить исследование',
          });
        }
      });
    return () => controller.abort();
  }, [id, key]);

  const run = current?.run;
  return (
    <section className={styles.page}>
      <Link to={ROUTES.home} className={styles.link}>
        К истории запусков
      </Link>
      <Card heading="Исследование" className={styles.card}>
        {!current ? (
          <p role="status">Загрузка исследования...</p>
        ) : current.error ? (
          <>
            <p role="alert" className={styles.error}>
              {current.error}
            </p>
            <Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>
              Повторить
            </Button>
          </>
        ) : (
          run && (
            <>
              <h1 className={styles.title}>{STRATEGY_LABELS[run.strategy_name]}</h1>
              <dl className={styles.details}>
                <dt>ID</dt>
                <dd>{run.id}</dd>
                <dt>Версия данных</dt>
                <dd>{run.dataset_version}</dd>
                <dt>Статус</dt>
                <dd>{STATUS_LABELS[run.status]}</dd>
                <dt>Прогресс</dt>
                <dd>{run.progress}%</dd>
                <dt>Доходность</dt>
                <dd>
                  {run.total_return_pct === null ? '—' : `${groupDigits(run.total_return_pct)} %`}
                </dd>
              </dl>
              {run.error_message && (
                <p role="alert" className={styles.error}>
                  {run.error_message}
                </p>
              )}
              <Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>
                Обновить
              </Button>
              <p className={styles.note}>
                Подробный отчёт и автоматическое обновление статуса будут доступны после подключения
                соответствующих экранов.
              </p>
            </>
          )
        )}
      </Card>
    </section>
  );
}
import { groupDigits } from '@/utils/groupDigits';
