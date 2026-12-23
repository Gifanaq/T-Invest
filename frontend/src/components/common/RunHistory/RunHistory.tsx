import { useId, useState } from 'react';

import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { formatLoadedAt, formatLoadedDate } from '@/utils';
import styles from './RunHistory.module.css';

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface RunHistoryItem {
  resultUrl?: string;
  id: string;
  strategy: string;
  period: string;
  dataVersion: string;
  versionId?: string;
  status: RunStatus;
  returnPercent: number | null;
  launchedAt: string;
}

interface RunHistoryProps {
  runs: RunHistoryItem[];
  onOpenRun?: (run: RunHistoryItem) => void;
  strategy?: string;
  strategies?: string[];
  onStrategyChange?: (strategy: string) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const STATUS_LABEL: Record<RunStatus, string> = {
  pending: 'Ожидает',
  running: 'Выполняется',
  completed: 'Готово',
  failed: 'Ошибка',
};

const RETURN_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'always',
});

export function RunHistory({
  runs,
  onOpenRun,
  strategy,
  strategies: suppliedStrategies,
  onStrategyChange,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
  loading,
  error,
  onRetry,
}: RunHistoryProps) {
  const [selectedStrategy, setSelectedStrategy] = useState('');
  const titleId = useId();
  const activeStrategy = strategy ?? selectedStrategy;
  const strategies = suppliedStrategies ?? [...new Set(runs.map((run) => run.strategy))];
  const filteredRuns =
    !onStrategyChange && activeStrategy
      ? runs.filter((run) => run.strategy === activeStrategy)
      : runs;

  const showActions = Boolean(onOpenRun || runs.some((run) => run.resultUrl));
  return (
    <section className={styles.history} aria-labelledby={titleId}>
      <div className={styles.toolbar}>
        <h2 id={titleId} className={styles.title}>
          История запусков
        </h2>
        <label className={styles.filter}>
          <span>Стратегия</span>
          <Select
            className={styles.select}
            value={activeStrategy}
            onChange={(event) =>
              onStrategyChange
                ? onStrategyChange(event.target.value)
                : setSelectedStrategy(event.target.value)
            }
          >
            <option value="">Все</option>
            {strategies.map((strategy) => (
              <option key={strategy} value={strategy}>
                {strategy}
              </option>
            ))}
          </Select>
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
              {showActions && <th scope="col" />}
            </tr>
          </thead>
          <tbody>
            {loading && filteredRuns.length === 0 ? (
              <tr>
                <td className={styles.emptyState} colSpan={showActions ? 8 : 7}>
                  <span role="status">Загрузка запусков...</span>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td className={styles.emptyState} colSpan={showActions ? 8 : 7}>
                  <p role="alert">{error}</p>
                  {onRetry && (
                    <Button variant="secondary" onClick={onRetry}>
                      Повторить
                    </Button>
                  )}
                </td>
              </tr>
            ) : (
              filteredRuns.map((run) => (
                <tr key={run.id}>
                  <td title={run.id}>{run.id.length > 16 ? run.id.slice(0, 8) : run.id}</td>
                  <td className={styles.strategy}>{run.strategy}</td>
                  <td className={styles.period}>{run.period}</td>
                  <td>
                    <span className={styles.version} title={run.versionId || run.dataVersion}>
                      {run.dataVersion}
                    </span>
                  </td>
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
                      : `${groupDigits(RETURN_FORMATTER.format(run.returnPercent))}%`}
                  </td>
                  <td className={styles.launchedAt}>
                    <time dateTime={run.launchedAt} title={`${formatLoadedAt(run.launchedAt)} МСК`}>
                      {formatLoadedDate(run.launchedAt)}
                    </time>
                  </td>
                  {showActions && (
                    <td className={styles.actionCell}>
                      {run.resultUrl ? (
                        <Link
                          className={styles.openButton}
                          to={run.resultUrl}
                          aria-label={`Открыть ${run.id}`}
                        >
                          Открыть ›
                        </Link>
                      ) : (
                        onOpenRun && (
                          <button
                            type="button"
                            className={styles.openButton}
                            onClick={() => onOpenRun(run)}
                          >
                            Открыть ›
                          </button>
                        )
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
            {!loading && !error && filteredRuns.length === 0 && (
              <tr>
                <td className={styles.emptyState} colSpan={showActions ? 8 : 7}>
                  {activeStrategy ? 'Нет запусков для выбранной стратегии.' : 'Запусков пока нет.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {((hasPrevious && onPrevious) || (hasNext && onNext)) && (
        <nav aria-label="Страницы истории" className={styles.pagination}>
          <Button variant="secondary" disabled={!hasPrevious || loading} onClick={onPrevious}>
            Назад
          </Button>
          <Button variant="secondary" disabled={!hasNext || loading} onClick={onNext}>
            Далее
          </Button>
        </nav>
      )}
    </section>
  );
}
import { groupDigits } from '@/utils/groupDigits';
