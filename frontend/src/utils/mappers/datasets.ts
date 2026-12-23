import type { DatasetResponse, DataVersion } from '@/types';

export function toDataVersion(dataset: DatasetResponse, selectedId: string | null): DataVersion {
  return {
    id: dataset.id,
    name: dataset.name,
    timeframe: dataset.timeframe,
    loadedAt: dataset.fetched_at,
    periodFrom: dataset.period_start.slice(0, 10),
    periodTo: dataset.period_end.slice(0, 10),
    instrumentsCount: dataset.securities_count,
    candlesCount: dataset.rows_count,
    isActive: dataset.id === selectedId,
    status: dataset.status,
    error: dataset.error_message,
    instruments: dataset.securities.map((security) => ({
      id: security.id,
      ticker: security.ticker,
      name: security.shortname,
      isTradable: security.is_tradable,
      type: security.instrument_type,
    })),
  };
}
