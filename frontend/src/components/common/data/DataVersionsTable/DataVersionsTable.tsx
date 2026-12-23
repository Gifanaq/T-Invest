import { Fragment, useId, useState } from 'react';

import { PixelIcon } from '@/components/ui/PixelIcon';
import type { DataVersion } from '@/types';
import { cn } from '@/utils/cn';
import { formatLoadedAt, formatLoadedDate } from '@/utils/format';

import { DatasetInstruments } from '../DatasetInstruments';
import styles from './DataVersionsTable.module.css';
import { formatNumber, formatPeriod } from './format';

interface DataVersionsTableProps {
  versions: readonly DataVersion[];
  /** Пользователь нажал «Выбрать» у версии. */
  onSelect: (versionId: string) => void;
  className?: string;
}

export function DataVersionsTable({ versions, onSelect, className }: DataVersionsTableProps) {
  const headingId = useId();
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
                <th scope="col" className={styles.instrumentColumn}>
                  Инстр.
                </th>
                <th scope="col" className={styles.numeric}>
                  Свечей
                </th>
                <th scope="col" aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {versions.map((version) => {
                const expanded = expandedId === version.id;
                const detailsId = `${headingId}-${version.id}-instruments`;
                return (
                  <Fragment key={version.id}>
                    <tr>
                      <th scope="row">
                        <div className={styles.versionCell}>
                          <span>{version.name.replace(/,\s*/g, ', ')}</span>
                          {version.timeframe && (
                            <span className={styles.muted}>
                              {version.timeframe === '24'
                                ? '1 день'
                                : version.timeframe === '60'
                                  ? '1 час'
                                  : version.timeframe + ' мин'}
                            </span>
                          )}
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
                        <time
                          dateTime={version.loadedAt}
                          title={`${formatLoadedAt(version.loadedAt)} МСК`}
                        >
                          {formatLoadedDate(version.loadedAt)}
                        </time>
                      </td>
                      <td>{formatPeriod(version.periodFrom, version.periodTo)}</td>
                      <td className={styles.instrumentColumn}>
                        {version.instruments ? (
                          <button
                            type="button"
                            className={styles.instrumentsToggle}
                            aria-label={`Инструменты версии ${version.name}: ${version.instrumentsCount}`}
                            aria-expanded={expanded}
                            aria-controls={expanded ? detailsId : undefined}
                            onClick={() => setExpandedId(expanded ? null : version.id)}
                          >
                            {formatNumber(version.instrumentsCount)}
                            <PixelIcon name="chevronDown" />
                          </button>
                        ) : (
                          formatNumber(version.instrumentsCount)
                        )}
                      </td>
                      <td className={styles.numeric}>{formatNumber(version.candlesCount)}</td>
                      <td className={styles.actionCell}>
                        {version.isActive ? (
                          <span className={styles.badge}>активная</span>
                        ) : (
                          <button
                            type="button"
                            className={styles.select}
                            disabled={version.status !== undefined && version.status !== 'ready'}
                            aria-label={`Выбрать версию ${version.name}`}
                            onClick={() => onSelect(version.id)}
                          >
                            Выбрать <span aria-hidden="true">›</span>
                          </button>
                        )}
                      </td>
                    </tr>
                    {expanded && version.instruments && (
                      <tr className={styles.detailsRow}>
                        <td colSpan={6} id={detailsId} className={styles.detailsCell}>
                          <DatasetInstruments
                            instruments={version.instruments}
                            versionName={version.name}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
