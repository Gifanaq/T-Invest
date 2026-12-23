import type {
  BacktestRunRequest,
  RunCreatedResponse,
  RunDetailResponse,
  RunSummaryResponse,
  StrategyId,
} from '@/types';

import { apiRequest } from './client';

interface ListRunsOptions {
  strategyName?: StrategyId;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}

export function listRuns(options: ListRunsOptions): Promise<RunSummaryResponse[]> {
  return apiRequest<RunSummaryResponse[]>('/runs', {
    params: {
      strategy_name: options.strategyName,
      limit: options.limit,
      offset: options.offset,
    },
    signal: options.signal,
  });
}

export function getRunSummary(id: string, signal?: AbortSignal): Promise<RunSummaryResponse> {
  return apiRequest<RunSummaryResponse>(`/runs/${encodeURIComponent(id)}`, { signal });
}

export function createRun(request: BacktestRunRequest): Promise<RunCreatedResponse> {
  return apiRequest<RunCreatedResponse>('/runs', { method: 'POST', data: request });
}

export function getRunResult(id: string, signal?: AbortSignal): Promise<RunDetailResponse> {
  return apiRequest<RunDetailResponse>(`/runs/${encodeURIComponent(id)}/result`, { signal });
}
