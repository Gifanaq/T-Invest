import { groupDigits } from '../format/groupDigits';

export function chartScale(min: number, max: number, unit: '₽' | '%') {
  const range = max - min;
  const target = (range || Math.abs(max) * 0.004 || 0.2) / 4;
  const order = 10 ** Math.floor(Math.log10(target));
  const factor = [1, 2, 2.5, 5, 10].reduce((best, next) =>
    Math.abs(next - target / order) < Math.abs(best - target / order) ? next : best,
  );
  const step = target >= 1 ? Math.round(factor * order) : factor * order;
  const lower = Math.floor(min / step);
  const upper = Math.ceil(max / step);
  // Keep at least one fifth of a tick interval between the line and the frame.
  const margin = step * 0.2;
  const bottom = lower - (min - lower * step < margin ? 1 : 0);
  const top = upper + (upper * step - max < margin ? 1 : 0);
  const intervals = top - bottom;
  const scale = (value: number) => (300 * (top - value / step)) / intervals;
  const labels = Array.from({ length: intervals + 1 }, (_, index) => {
    const value = Number(((top - index) * step).toPrecision(14));
    const text = value.toLocaleString('ru-RU', { maximumFractionDigits: 12 });
    return groupDigits(text) + (unit === '₽' ? ' ₽' : '%');
  });
  const grid = Array.from(
    { length: intervals - 1 },
    (_, i) => `M0 ${(300 * (i + 1)) / intervals}H1000`,
  ).join(' ');
  return { scale, labels, grid };
}
