import { Fragment } from 'react';
import { generatePath, Link } from 'react-router';

import { RunHistory, type RunHistoryItem } from '@/components/common/dashboard/RunHistory';
import { Button } from '@/components/ui/Button';
import { InfoCard } from '@/components/ui/InfoCard';
import { ROUTES } from '@/config/routes';
import { getStrategyLabel, STRATEGY_OPTIONS } from '@/config/strategies';
import { useDatasetStore } from '@/stores';
import type { RunSummaryResponse } from '@/types';
import { formatLoadedAt, formatLoadedDate, formatResearchPeriod } from '@/utils/format';

import styles from './HomePage.module.css';
import { useRunHistory } from './hooks/useRunHistory';

const strategyLabels = STRATEGY_OPTIONS.map(({ label }) => label);

function toItem(run: RunSummaryResponse, datasetName?: string): RunHistoryItem {
  const percent = run.total_return_pct === null ? null : Number(run.total_return_pct);
  return {
    id: run.id,
    strategy: getStrategyLabel(run.strategy_name),
    period: formatResearchPeriod(run.period_start, run.period_end),
    dataVersion: datasetName || run.dataset_version,
    versionId: run.dataset_version,
    status: run.status,
    returnPercent: percent !== null && Number.isFinite(percent) ? percent : null,
    launchedAt: run.created_at,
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
  const { runs, strategy, ...history } = useRunHistory();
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
          value={`${strategyLabels.length} шт.`}
          description={
            <ul className={styles.strategyList}>
              {strategyLabels.map((strategy, index) => (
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
        runs={runs.map((run) =>
          toItem(run, datasets.find((item) => item.id === run.dataset_id)?.name),
        )}
        strategy={strategy ? getStrategyLabel(strategy) : ''}
        strategies={strategyLabels}
        {...history}
      />
    </section>
  );
}
