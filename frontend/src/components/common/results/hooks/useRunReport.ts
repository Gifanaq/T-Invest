import { useEffect, useMemo, useState } from 'react';

import { getRunResult } from '@/services/api';
import { useDatasetStore } from '@/stores';
import type { RunDetailResponse } from '@/types';
import { toResult } from '@/utils/mappers';

export function useRunReport(id: string) {
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState<RunDetailResponse | null>(null);
  const dataset = useDatasetStore((state) =>
    state.datasets.find((item) => item.id === run?.passport_config.dataset_id),
  );
  const result = useMemo(
    () => (run ? toResult(run, dataset?.name, dataset?.timeframe) : null),
    [run, dataset],
  );
  const [error, setError] = useState('');
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getRunResult(id, controller.signal)
      .then((run) => {
        if (controller.signal.aborted) return;
        if (run.status !== 'completed') {
          setShowStatus(true);
          return;
        }
        if (run.report_data) setRun(run);
        else setError('Сервер не вернул данные отчёта.');
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'Не удалось загрузить отчёт');
        }
      });
    return () => controller.abort();
  }, [id, attempt]);

  const retry = () => {
    setError('');
    setAttempt((value) => value + 1);
  };

  return { result, error, showStatus, retry };
}
