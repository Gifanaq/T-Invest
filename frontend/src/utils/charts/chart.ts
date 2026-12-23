import type { EquityPointResponse, Result, Trade } from '@/types';

export const DAY = 86400000;
export const HOUR = DAY / 24;
export const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' });
export const dateTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function isIntraday(result: Result) {
  if (result.timeframe) return ['1', '60'].includes(result.timeframe);
  const points = result.equityCurve;
  return points.some((point, index) => {
    const previous = points[index - 1];
    const gap = previous ? Date.parse(point.timestamp) - Date.parse(previous.timestamp) : 0;
    return gap > 0 && gap < DAY;
  });
}

export function chartStep(result: Result) {
  return result.timeframe === '1' ? HOUR / 60 : isIntraday(result) ? HOUR : DAY;
}

export const MIN_DAYS = 7;

export function pointerFraction(svg: SVGSVGElement, clientX: number) {
  const { left, width } = svg.getBoundingClientRect();
  return Math.max(0, Math.min(1, (clientX - left) / width));
}

export function tradeDay(trade: Trade, start: number) {
  return (Date.parse(trade.timestamp) - start) / DAY;
}

export function sampleCurve(points: EquityPointResponse[], timestamp: number) {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const point = points[mid];
    if (point && Date.parse(point.timestamp) < timestamp) lo = mid + 1;
    else hi = mid;
  }
  const left = points[lo - 1],
    right = points[lo];
  if (!left || !right) return left ?? right;
  return timestamp - Date.parse(left.timestamp) <= Date.parse(right.timestamp) - timestamp
    ? left
    : right;
}
