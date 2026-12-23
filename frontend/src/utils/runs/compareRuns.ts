import type { RunDetailResponse } from '@/types';

const decimal = (value: string) => {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) return value;
  const [whole, fraction = ''] = value.split('.');
  const trimmed = fraction.replace(/0+$/, '');
  return `${whole}${trimmed ? `.${trimmed}` : ''}`;
};

function normalize(value: unknown): unknown {
  if (typeof value === 'string') return /^-?\d+(?:\.\d+)?$/.test(value) ? decimal(value) : value;
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, normalize(item)]),
    );
  return value;
}

const equal = (a: unknown, b: unknown) =>
  JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

export function compareRuns(original: RunDetailResponse, repeat: RunDetailResponse): string {
  if (
    original.dataset_id !== repeat.dataset_id ||
    original.dataset_version !== repeat.dataset_version ||
    original.code_version !== repeat.code_version
  )
    return 'Повторный запуск выполнен на других данных или версии кода.';
  if (!equal(original.passport_config, repeat.passport_config))
    return 'Параметры повторного запуска отличаются от исходных.';
  if (!original.report_data || !repeat.report_data)
    return 'Недостаточно данных отчёта, чтобы подтвердить совпадение запусков.';
  if (!equal(original.report_data, repeat.report_data))
    return 'Результаты повторного запуска отличаются от исходных.';
  const metrics = [
    'total_return_pct',
    'max_drawdown_pct',
    'turnover',
    'max_concentration_pct',
    'total_costs',
    'final_equity',
    'cagr_pct',
    'sharpe_ratio',
    'win_rate_pct',
    'trades_count',
  ] as const;
  if (metrics.some((key) => !equal(original[key], repeat[key])))
    return 'Метрики повторного запуска отличаются от исходных.';
  return 'Повторный запуск полностью совпадает с исходным.';
}
