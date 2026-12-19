const dateTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Moscow',
});

const numberFormat = new Intl.NumberFormat('ru-RU');

/** '2026-10-14T09:12:00Z' → '14.10.2026 12:12' (МСК) */
export function formatLoadedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return dateTimeFormat.format(date).replace(',', '');
}

/** ('2020-01-03', '2024-12-30') → '2020–2024'; в пределах одного года — '2022' */
export function formatPeriod(from: string, to: string): string {
  const fromYear = from.slice(0, 4);
  const toYear = to.slice(0, 4);
  return fromYear === toYear ? fromYear : `${fromYear}–${toYear}`;
}

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}
