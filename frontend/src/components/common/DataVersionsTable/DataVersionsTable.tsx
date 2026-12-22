import { useId } from 'react';

import type { DataVersion } from '@/types';
import { cn } from '@/utils';

import styles from './DataVersionsTable.module.css';
import { formatLoadedAt, formatNumber, formatPeriod } from './format';

interface DataVersionsTableProps {
  versions: readonly DataVersion[];
  /** Пользователь нажал «Выбрать» у версии. */
  onSelect: (versionId: string) => void;
  className?: string;
}

export function DataVersionsTable({ versions, onSelect, className }: DataVersionsTableProps) {
  const headingId = useId();

  return (
    <section className={cn(styles.panel, className)} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        Сохранённые версии
      </h2>

      {versions.length === 0 ? (
        <p className={styles.empty}>Загруженных версий пока нет.</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Версия</th>
                <th scope="col">Загружена</th>
                <th scope="col">Период</th>
                <th scope="col" className={styles.numeric}>
                  Инстр.
                </th>
                <th scope="col" className={styles.numeric}>
                  Свечей
                </th>
                <th scope="col" aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {versions.map((version) => (
                <tr key={version.id}>
                  <th scope="row">
                    <div className={styles.versionCell}>
                      <span>{version.name}</span>
                      {version.isActive && <span className={styles.badge}>активная</span>}
                      {version.status === 'downloading' && (
                        <span className={styles.muted}>Загружается</span>
                      )}
                      {version.status === 'failed' && (
                        <span className={styles.muted} title={version.error ?? undefined}>
                          Ошибка загрузки
                        </span>
                      )}
                    </div>
                  </th>
                  <td className={cn(styles.muted, styles.wrap)}>
                    {formatLoadedAt(version.loadedAt)}
                  </td>
                  <td>{formatPeriod(version.periodFrom, version.periodTo)}</td>
                  <td className={styles.numeric}>{version.instrumentsCount}</td>
                  <td className={styles.numeric}>{formatNumber(version.candlesCount)}</td>
                  <td className={styles.actionCell}>
                    <button
                      type="button"
                      className={styles.select}
                      disabled={version.status !== undefined && version.status !== 'ready'}
                      aria-label={`Выбрать версию ${version.name}`}
                      onClick={() => onSelect(version.id)}
                    >
                      Выбрать <span aria-hidden="true">›</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
