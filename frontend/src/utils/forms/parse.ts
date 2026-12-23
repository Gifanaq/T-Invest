export const TICKER_PATTERN = /^[A-Z0-9]{1,12}$/;

/** «sber, GAZP,, sber,» → ['SBER', 'GAZP'] */
export function parseTickers(raw: string): string[] {
  const tickers = raw
    .split(',')
    .map((ticker) => ticker.trim().toUpperCase())
    .filter(Boolean);
  return [...new Set(tickers)];
}

/** Поддерживает запятую как десятичный разделитель и пробелы в качестве разделителя тысяч. */
export function parseLocaleNumber(raw: string): number {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  if (normalized === '') return Number.NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function parseStrictInteger(raw: string): number {
  const normalized = raw.replace(/\s+/g, '');
  if (!/^-?\d+$/.test(normalized)) return Number.NaN;
  const parsed = Number.parseInt(normalized, 10);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
}
