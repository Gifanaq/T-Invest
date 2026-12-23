import { DAY, HOUR } from './chart';

export function displayInterval(span: number, step: number) {
  if (step >= DAY) return 0;
  const minutes = span > 7 * DAY ? 60 : span > DAY ? 15 : span > 6 * HOUR ? 5 : 0;
  const interval = span > 31 * DAY ? Math.ceil(span / DAY / 30) * HOUR : minutes * (HOUR / 60);
  return interval > step ? interval : 0;
}

// Only populate intervals with observations. Keep the original time axis across market breaks.
export function sampleSeries<T extends object>(
  points: T[],
  interval: number,
  time: (point: T) => number,
  value: (point: T) => number | null,
  mode?: 'peak' | ((last: T, mean: number) => T),
): T[] {
  if (!interval) return points;
  const output: T[] = [];
  let start = 0;
  while (start < points.length) {
    const point = points[start];
    if (!point) break;
    const initial = value(point);
    if (initial === null) {
      output.push(point);
      start++;
      continue;
    }
    const bucket = Math.floor(time(point) / interval);
    let sum = initial;
    let peak = point;
    let magnitude = Math.abs(initial);
    let last = point;
    let end = start + 1;
    while (end < points.length) {
      const next = points[end];
      if (!next || Math.floor(time(next) / interval) !== bucket) break;
      const amount = value(next);
      if (amount === null) break;
      last = next;
      sum += amount;
      if (Math.abs(amount) > magnitude) {
        magnitude = Math.abs(amount);
        peak = next;
      }
      end++;
    }
    const selected = mode === 'peak' ? peak : last;
    // Anchor the left edge so the first trades still have a line beneath them.
    if (start === 0 && selected !== point) output.push(point);
    output.push(typeof mode === 'function' ? mode(last, sum / (end - start)) : selected);
    start = end;
  }
  return output;
}
