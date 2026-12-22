const numberFormat = new Intl.NumberFormat('ru-RU', { useGrouping: false });

/** ('2020-01-03', '2024-12-30') → '2020–2024'; в пределах одного года — '2022' */
export function formatPeriod(from: string, to: string): string {
  const fromYear = from.slice(0, 4);
  const toYear = to.slice(0, 4);
  return fromYear === toYear ? fromYear : `${fromYear}–${toYear}`;
}

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}
