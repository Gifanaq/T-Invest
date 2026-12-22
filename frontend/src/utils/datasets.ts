import type { DatasetResponse, DataVersion } from '@/types';

export function toDataVersion(dataset: DatasetResponse, selectedId: string | null): DataVersion {
  return {
    id: dataset.id,
    name: dataset.name,
    loadedAt: dataset.fetched_at,
    periodFrom: dataset.period_start.slice(0, 10),
    periodTo: dataset.period_end.slice(0, 10),
    instrumentsCount: dataset.securities_count,
    candlesCount: dataset.rows_count,
    isActive: dataset.id === selectedId,
    status: dataset.status,
    error: dataset.error_message,
  };
}
