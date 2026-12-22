import { generatePath } from 'react-router';

import { RunHistory, type RunHistoryItem } from '@/components/common/RunHistory';
import { InfoCard } from '@/components/ui/InfoCard';

import { ROUTES } from '@/config/routes';
import { results } from '@/mocks';
import styles from './HomePage.module.css';

const runs: RunHistoryItem[] = [
  {
    id: 'R-0042',
    strategy: 'MA Crossover',
    period: '2021-01-04 — 2023-12-29',
    dataVersion: 'moex-v12',
    status: 'running',
    returnPercent: null,
    launchedAt: '18.10 14:02',
  },
  {
    id: 'R-0041',
    strategy: 'Buy & Hold',
    period: '2020-01-03 — 2024-12-30',
    dataVersion: 'moex-v12',
    status: 'completed',
    returnPercent: 12.47,
    launchedAt: '18.10 13:40',
  },
  {
    id: 'R-0040',
    strategy: 'Mean Reversion',
    period: '2022-03-01 — 2022-12-30',
    dataVersion: 'moex-v12',
    status: 'completed',
    returnPercent: 2.64,
    launchedAt: '17.10 19:15',
  },
  {
    id: 'R-0039',
    strategy: 'Mean Reversion',
    period: '2022-03-01 — 2022-12-30',
    dataVersion: 'moex-v11',
    status: 'completed',
    returnPercent: -3.08,
    launchedAt: '17.10 18:51',
  },
  {
    id: 'R-0038',
    strategy: 'MA Crossover',
    period: '2020-01-03 — 2021-12-30',
    dataVersion: 'moex-v11',
    status: 'completed',
    returnPercent: 5.91,
    launchedAt: '16.10 11:20',
  },
  {
    id: 'R-0037',
    strategy: 'Buy & Hold',
    period: '2023-01-03 — 2023-12-29',
    dataVersion: 'moex-v11',
    status: 'completed',
    returnPercent: 41.3,
    launchedAt: '15.10 16:07',
  },
];

const history = runs.map((run) => ({
  ...run,
  resultUrl:
    run.status === 'running'
      ? generatePath(ROUTES.researchStatus, { id: run.id })
      : results.some((result) => result.id === run.id)
        ? generatePath(ROUTES.results, { id: run.id })
        : undefined,
}));

export function HomePage() {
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
          value="moex-v12"
          description="загружена 14.10.2026 · 2020–2024"
        />
        <InfoCard
          label="Эталонные стратегии"
          value="3 шт."
          description="Buy & Hold · MA Crossover · Mean Reversion"
          accent
        />
        <InfoCard
          label="Торговый календарь"
          value="2020–2024"
          description="время сессий — московское"
        />
      </div>
      <RunHistory runs={history} />
    </section>
  );
}
