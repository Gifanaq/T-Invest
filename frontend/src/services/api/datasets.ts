import type { DatasetResponse, SecurityResponse } from '@/types';

import { apiRequest } from './client';

export function listDatasets(signal?: AbortSignal): Promise<DatasetResponse[]> {
  return apiRequest<DatasetResponse[]>('/datasets', { signal });
}

export function listSecurities(
  datasetId: string,
  signal?: AbortSignal,
): Promise<SecurityResponse[]> {
  return apiRequest<SecurityResponse[]>('/securities', {
    params: { dataset_id: datasetId, tradable_only: true },
    signal,
  });
}
