import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

import { getRunResult } from '@/services/api';
import type { Result } from '@/types';
import { compareRuns, isBackendRunId } from '@/utils/runs';

export function useRunComparison(result: Result) {
  const originalId = useLocation().state?.originalId;
  const [comparison, setComparison] = useState('');
  useEffect(() => {
    if (!isBackendRunId(originalId) || originalId === result.id) return;
    const controller = new AbortController();
    void getRunResult(originalId, controller.signal)
      .then((original) => {
        if (!controller.signal.aborted) setComparison(compareRuns(original, result.raw));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setComparison('Не удалось получить исходный отчёт для сравнения.');
      });
    return () => controller.abort();
  }, [originalId, result.id, result.raw]);
  return comparison;
}
