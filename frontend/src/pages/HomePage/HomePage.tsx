import { Fragment, useEffect, useState } from 'react';
import { generatePath, Link } from 'react-router';

import { RunHistory, type RunHistoryItem } from '@/components/common/RunHistory';
import { Button } from '@/components/ui/Button';
import { InfoCard } from '@/components/ui/InfoCard';
import { ROUTES } from '@/config/routes';
import { listRuns } from '@/services/api';
import { useDatasetStore } from '@/stores';
import type { RunSummaryResponse, StrategyId } from '@/types';
import { formatLoadedAt, formatLoadedDate } from '@/utils';

import styles from './HomePage.module.css';

const PAGE_SIZE = 20;
const STRATEGIES: Record<StrategyId, string> = {
  buy_and_hold: 'Buy & Hold',
  ma_crossover: 'MA Crossover',
  mean_reversion: 'Mean Reversion',
};

interface HistoryResponse {
  key: string;
  runs: RunSummaryResponse[];
  error: string | null;
}

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}.${month}.${year}`;
}

function formatLaunchedAt(value: string) {
  return new Date(value).toLocaleString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toItem(run: RunSummaryResponse): RunHistoryItem {
  const percent = run.total_return_pct === null ? null : Number(run.total_return_pct);
  return {
    id: run.id,
    strategy: STRATEGIES[run.strategy_name],
    period: `${formatDate(run.period_start)} — ${formatDate(run.period_end)}`,
    dataVersion: run.dataset_version,
    status: run.status,
    returnPercent: percent !== null && Number.isFinite(percent) ? percent : null,
    launchedAt: formatLaunchedAt(run.created_at),
    resultUrl: generatePath(run.status === 'completed' ? ROUTES.results : ROUTES.researchStatus, {
      id: run.id,
    }),
  };
}

export function HomePage() {
  const {
    datasets,
    selectedId,
    status: datasetStatus,
    error: datasetError,
    loadDatasets,
  } = useDatasetStore();
  const [strategy, setStrategy] = useState<StrategyId | ''>('');
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<HistoryResponse | null>(null);
  const key = `${strategy}:${offset}:${retry}`;
  const currentResponse = response?.key === key ? response : null;
  const runs = currentResponse?.runs ?? [];

  useEffect(() => {
    const controller = new AbortController();
    void listRuns({
      strategyName: strategy || undefined,
      limit: PAGE_SIZE + 1,
      offset,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setResponse({ key, runs: result, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResponse({
            key,
            runs: [],
            error: error instanceof Error ? error.message : 'Не удалось загрузить историю запусков',
          });
        }
      });
    return () => controller.abort();
  }, [key, strategy, offset]);

  const dataset = datasets.find((item) => item.id === selectedId);
  const datasetLoading = datasetStatus === 'idle' || datasetStatus === 'loading';

  return (
    <section className={styles.page}>
      <div>
        <h1 className={styles.heading}>Исследования</h1>
        <p className={styles.description}>
          Проверка учебных стратегий на данных Мосбиржи 2020–2024
        </p>
      </div>
      <div className={styles.cardsGrid}>
        <InfoCard
          label="Активная версия данных"
          value={dataset?.name ?? (datasetLoading ? 'Загрузка...' : 'Нет данных')}
          description={
            dataset ? (
              <>
                <span className={styles.cardLine}>
                  загружена{' '}
                  <time
                    dateTime={dataset.fetched_at}
                    title={`${formatLoadedAt(dataset.fetched_at)} МСК`}
                  >
                    {formatLoadedDate(dataset.fetched_at)}
                  </time>
                </span>
                <span className={styles.cardLine}>
                  период {dataset.period_start.slice(0, 4)}–{dataset.period_end.slice(0, 4)}
                </span>
              </>
            ) : (
              (datasetError ?? 'Выберите готовую версию данных')
            )
          }
        />
        <InfoCard
          label="Эталонные стратегии"
          value={`${Object.keys(STRATEGIES).length} шт.`}
          description={
            <ul className={styles.strategyList}>
              {Object.values(STRATEGIES).map((strategy, index) => (
                <Fragment key={strategy}>
                  {index > 0 && ' '}
                  <li>
                    {index > 0 && <span aria-hidden="true">·&nbsp;</span>}
                    {strategy.split(' ').join('\u00a0')}
                  </li>
                </Fragment>
              ))}
            </ul>
          }
          accent
        />
        <InfoCard
          label="Торговый календарь"
          value="2020–2024"
          description={
            <>
              <span className={styles.cardLine}>время сессий — МСК</span>
            </>
          }
        />
      </div>
      {datasetStatus === 'error' && (
        <Button variant="secondary" onClick={() => void loadDatasets()}>
          Повторить загрузку версий
        </Button>
      )}
      {datasetStatus === 'ready' && !dataset && (
        <Link className={styles.dataLink} to={ROUTES.data}>
          Перейти к данным
        </Link>
      )}
      <RunHistory
        runs={runs.slice(0, PAGE_SIZE).map(toItem)}
        strategy={strategy ? STRATEGIES[strategy] : ''}
        strategies={Object.values(STRATEGIES)}
        onStrategyChange={(value) => {
          const selected = (Object.keys(STRATEGIES) as StrategyId[]).find(
            (id) => STRATEGIES[id] === value,
          );
          setStrategy(selected ?? '');
          setOffset(0);
        }}
        loading={!currentResponse}
        error={currentResponse?.error}
        onRetry={() => setRetry((value) => value + 1)}
        hasPrevious={offset > 0}
        hasNext={runs.length > PAGE_SIZE}
        onPrevious={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}
        onNext={() => setOffset((value) => value + PAGE_SIZE)}
      />
    </section>
  );
}
