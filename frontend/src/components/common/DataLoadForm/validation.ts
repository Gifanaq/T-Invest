import type { DataSource } from '@/types';

export const PERIOD_MIN = '2020-01-01';
export const PERIOD_MAX = '2024-12-31';

const TICKER_PATTERN = /^[A-Z0-9]{1,12}$/;

export interface LoadFormValues {
  source: DataSource;
  instruments: string;
  dateFrom: string;
  dateTo: string;
}

export type LoadFormErrors = Partial<Record<'instruments' | 'dateFrom' | 'dateTo', string>>;

export const DEFAULT_VALUES: LoadFormValues = {
  source: 'moex',
  instruments: '',
  dateFrom: '2020-01-03',
  dateTo: '2024-12-30',
};

/** «sber, GAZP,, sber,» → ['SBER', 'GAZP'] */
export function parseTickers(raw: string): string[] {
  const tickers = raw
    .split(',')
    .map((ticker) => ticker.trim().toUpperCase())
    .filter(Boolean);
  return [...new Set(tickers)];
}

function validateDate(value: string, emptyMessage: string): string | undefined {
  if (!value) {
    return emptyMessage;
  }
  // Формат YYYY-MM-DD позволяет сравнивать даты как строки.
  if (value < PERIOD_MIN || value > PERIOD_MAX) {
    return 'Период данных: 2020–2024';
  }
  return undefined;
}

export function validateLoadForm(values: LoadFormValues): LoadFormErrors {
  const errors: LoadFormErrors = {};

  const tickers = parseTickers(values.instruments);
  const invalid = tickers.filter((ticker) => !TICKER_PATTERN.test(ticker));
  if (tickers.length === 0) {
    errors.instruments = 'Укажите хотя бы один тикер';
  } else if (invalid.length > 0) {
    errors.instruments = `Некорректный тикер: ${invalid.join(', ')}`;
  }

  const fromError = validateDate(values.dateFrom, 'Укажите начало периода');
  const toError = validateDate(values.dateTo, 'Укажите конец периода');
  if (fromError) {
    errors.dateFrom = fromError;
  }
  if (toError) {
    errors.dateTo = toError;
  }
  if (!fromError && !toError && values.dateFrom > values.dateTo) {
    errors.dateTo = 'Конец периода раньше начала';
  }

  return errors;
}
