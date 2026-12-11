import { useId, useState } from 'react';

import styles from './RunHistory.module.css';

export type RunStatus = 'running' | 'completed' | 'failed';

export interface RunHistoryItem {
  id: string;
  strategy: string;
  period: string;
  dataVersion: string;
  status: RunStatus;
  returnPercent: number | null;
  launchedAt: string;
}

interface RunHistoryProps {
  runs: RunHistoryItem[];
  onOpenRun?: (run: RunHistoryItem) => void;
}

const STATUS_LABEL: Record<RunStatus, string> = {
  running: 'Выполняется',
  completed: 'Готово',
  failed: 'Ошибка',
};

const RETURN_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'always',
});

export function RunHistory({ runs, onOpenRun }: RunHistoryProps) {
  const [selectedStrategy, setSelectedStrategy] = useState('');
  const titleId = useId();
  const strategies = [...new Set(runs.map((run) => run.strategy))];
  const filteredRuns = selectedStrategy
    ? runs.filter((run) => run.strategy === selectedStrategy)
    : runs;

  return (
    <section className={styles.history} aria-labelledby={titleId}>
      <div className={styles.toolbar}>
        <h2 id={titleId} className={styles.title}>
          История запусков
        </h2>
        <label className={styles.filter}>
          <span>Стратегия</span>
          <select
            className={styles.select}
            value={selectedStrategy}
            onChange={(event) => setSelectedStrategy(event.target.value)}
          >
            <option value="">Все</option>
            {strategies.map((strategy) => (
              <option key={strategy} value={strategy}>
                {strategy}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <caption className={styles.visuallyHidden}>История запусков стратегий</caption>
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Стратегия</th>
              <th scope="col">Период</th>
              <th scope="col">Данные</th>
              <th scope="col" className={styles.statusHeading}>
                Статус
              </th>
              <th scope="col" className={styles.returnHeading}>
                Доходн.
              </th>
              <th scope="col">Запущен</th>
              {onOpenRun && <th scope="col" />}
            </tr>
          </thead>
          <tbody>
            {filteredRuns.map((run) => (
              <tr key={run.id}>
                <td>{run.id}</td>
                <td>{run.strategy}</td>
                <td>{run.period}</td>
                <td>{run.dataVersion}</td>
                <td className={styles.statusCell}>
                  <span className={`${styles.status} ${styles[run.status]}`}>
                    {STATUS_LABEL[run.status]}
                  </span>
                </td>
                <td
                  className={`${styles.returnCell} ${
                    run.returnPercent === null
                      ? styles.returnPending
                      : run.returnPercent < 0
                        ? styles.returnNegative
                        : styles.returnPositive
                  }`}
                >
                  {run.returnPercent === null
                    ? '—'
                    : `${RETURN_FORMATTER.format(run.returnPercent)} %`}
                </td>
                <td className={styles.launchedAt}>{run.launchedAt}</td>
                {onOpenRun && (
                  <td className={styles.actionCell}>
                    <button
                      type="button"
                      className={styles.openButton}
                      onClick={() => onOpenRun(run)}
                    >
                      Открыть ›
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {filteredRuns.length === 0 && (
              <tr>
                <td className={styles.emptyState} colSpan={onOpenRun ? 8 : 7}>
                  Нет запусков для выбранной стратегии.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
