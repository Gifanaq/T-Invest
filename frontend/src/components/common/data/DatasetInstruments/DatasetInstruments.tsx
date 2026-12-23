import type { DatasetInstrument } from '@/types';
import { cn } from '@/utils/cn';

import styles from './DatasetInstruments.module.css';

interface DatasetInstrumentsProps {
  instruments: readonly DatasetInstrument[];
  versionName: string;
}

export function DatasetInstruments({ instruments, versionName }: DatasetInstrumentsProps) {
  const sorted = [...instruments].sort((a, b) => a.ticker.localeCompare(b.ticker));

  return (
    <section className={styles.panel} aria-label={`Состав версии ${versionName}`}>
      <h3 className={styles.title}>Инструменты</h3>
      {sorted.length === 0 ? (
        <p className={styles.empty}>В этой версии пока нет инструментов.</p>
      ) : (
        <ul className={styles.list}>
          {sorted.map((instrument) => (
            <li key={instrument.id} className={styles.item}>
              <span className={styles.ticker}>{instrument.ticker}</span>
              <span className={styles.name}>{instrument.name}</span>
              <span
                className={cn(
                  styles.badge,
                  instrument.ticker === 'IMOEX'
                    ? styles.benchmark
                    : instrument.isTradable
                      ? styles.tradable
                      : styles.unavailable,
                )}
              >
                {instrument.ticker === 'IMOEX'
                  ? 'Бенчмарк'
                  : instrument.isTradable
                    ? 'Торгуемый'
                    : instrument.type === 'index'
                      ? 'Индекс'
                      : 'Нет торгов'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
