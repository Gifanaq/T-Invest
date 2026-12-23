import { useEffect, useState } from 'react';

import { STRATEGY_OPTIONS } from '@/config/strategies';
import { listRuns } from '@/services/api';
import type { RunSummaryResponse, StrategyId } from '@/types';

const PAGE_SIZE = 10;

interface HistoryResponse {
  key: string;
  offset: number;
  runs: RunSummaryResponse[];
  error: string | null;
}

export function useRunHistory() {
  const [strategy, setStrategy] = useState<StrategyId | ''>('');
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<HistoryResponse | null>(null);
  const key = `${strategy}:${offset}:${retry}`;
  const currentResponse = response?.key === key ? response : null;
  const runs = response?.runs ?? [];

  useEffect(() => {
    const controller = new AbortController();
    void listRuns({
      strategyName: strategy || undefined,
      limit: PAGE_SIZE + 1,
      offset,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setResponse({ key, offset, runs: result, error: null });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResponse({
            key,
            offset,
            runs: [],
            error: error instanceof Error ? error.message : 'Не удалось загрузить историю запусков',
          });
        }
      });
    return () => controller.abort();
  }, [key, strategy, offset]);

  const changeStrategy = (value: string) => {
    const selected = STRATEGY_OPTIONS.find(({ label }) => label === value)?.id ?? '';
    if (selected === strategy) return;
    setResponse(null);
    setStrategy(selected);
    setOffset(0);
  };

  return {
    runs: runs.slice(0, PAGE_SIZE),
    strategy,
    onStrategyChange: changeStrategy,
    loading: !currentResponse,
    error: currentResponse?.error,
    onRetry: () => setRetry((value) => value + 1),
    hasPrevious: (response?.offset ?? offset) > 0,
    hasNext: runs.length > PAGE_SIZE,
    onPrevious: () => setOffset((value) => Math.max(0, value - PAGE_SIZE)),
    onNext: () => setOffset((value) => value + PAGE_SIZE),
  };
}
