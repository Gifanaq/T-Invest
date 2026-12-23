/**
 * Разрешает латинские буквы, цифры, запятые и пробелы; приводит буквы к верхнему регистру.
 */
export function sanitizeTickersInput(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9, ]/g, '');
}

/**
 * Разрешает только цифры (0–9).
 */
export function sanitizeIntegerInput(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Разрешает только цифры и одну запятую в качестве десятичного разделителя.
 */
export function sanitizeDecimalInput(value: string, maxDecimals?: number): string {
  const cleaned = value.replace(/\./g, ',').replace(/[^\d,]/g, '');
  const commaIndex = cleaned.indexOf(',');
  if (commaIndex === -1) return cleaned;

  const integerPart = cleaned.slice(0, commaIndex);
  const rawFraction = cleaned.slice(commaIndex + 1).replace(/,/g, '');
  const fractionPart = maxDecimals !== undefined ? rawFraction.slice(0, maxDecimals) : rawFraction;

  return `${integerPart},${fractionPart}`;
}
