import type { EquityPointResponse, Trade } from '@/types';
export const DAY = 86400000;
export const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' });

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
