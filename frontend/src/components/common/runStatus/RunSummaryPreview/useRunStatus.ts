import { useCallback, useEffect, useState } from 'react';

import { getRunSummary } from '@/services/api';
import type { RunSummaryResponse } from '@/types';

interface RunStatusState {
  key: string;
  run: RunSummaryResponse | null;
  error: string | null;
}

export function useRunStatus(id: string) {
  const [state, setState] = useState<RunStatusState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const key = `${id}:${attempt}`;
  const current = state?.key === key ? state : null;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchRun() {
      try {
        const run = await getRunSummary(id, signal);
        if (signal.aborted) return;
        setState({ key, run, error: null });
        if (run.status === 'pending' || run.status === 'running') {
          timer = setTimeout(fetchRun, 2000);
        }
      } catch (error) {
        if (signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Не удалось получить исследование';
        setState({ key, run: null, error: message });
      }
    }

    void fetchRun();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, key]);

  return { run: current?.run ?? null, error: current?.error ?? null, retry };
}
