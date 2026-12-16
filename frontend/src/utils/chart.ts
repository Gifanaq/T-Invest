import type { Result, Trade } from '@/types';
export const DAY = 86400000;
export const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC' });

export const MIN_DAYS = 7;

export function pointerFraction(svg: SVGSVGElement, clientX: number) {
  const { left, width } = svg.getBoundingClientRect();
  return Math.max(0, Math.min(1, (clientX - left) / width));
}

export function tradeDay(trade: Trade, start: number) {
  return (Date.parse(trade.time.slice(0, 10)) - start) / DAY;
}

// The mock SVG stores pixels, not a series of portfolio valuations.
export function sampleCurve(result: Result, points: [number, number][], x: number, mode: string) {
  const next = points.findIndex(([px]) => px > x);
  const [left, y0] = points[next < 0 ? points.length - 1 : next - 1] ?? [0, result.baseline];
  const right = points[next];
  const y =
    mode === 'Линия' && right ? y0 + ((right[1] - y0) * (x - left)) / (right[0] - left) : y0;
  const last = points.at(-1)?.[1] ?? y;
  const change = (result.baseline - y) / (result.baseline - last);
  const amount = result.initialCapital + change * (result.finalCapital - result.initialCapital);
  return { y, amount, approx: x > 0 && x < 1000 };
}
