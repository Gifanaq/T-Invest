import type { Result } from '@/types';
import { chartScale, DAY, displayInterval, sampleSeries } from '@/utils/charts';

interface EquityOptions {
  points: Result['equityCurve'];
  initialCapital: number;
  periodStart: string;
  step: number;
  total: number;
  span: number;
  first: number;
  visibleEnd: number;
  axis: string;
  benchmark: boolean;
}

export function buildEquity({
  points,
  initialCapital,
  periodStart,
  step,
  total,
  span,
  first,
  visibleEnd,
  axis,
  benchmark,
}: EquityOptions) {
  const start = Date.parse(points[0]?.timestamp ?? periodStart);
  // The last step before the left edge continues until the next observation.
  const next = points.findIndex((p) => Date.parse(p.timestamp) > first);
  const from = Math.max(0, (next < 0 ? points.length : next) - 1);
  const after = points.findIndex((p) => Date.parse(p.timestamp) > visibleEnd);
  const windowPoints = points.slice(from, after < 0 ? points.length : after);
  const values = windowPoints.flatMap((p) =>
    benchmark ? [Number(p.equity), Number(p.benchmark_equity)] : [Number(p.equity)],
  );
  if (!values.length || span === total) values.push(initialCapital);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const axisValue = (amount: number) =>
    axis === '%' ? ((amount - initialCapital) / initialCapital) * 100 : amount;
  const y = chartScale(axisValue(min), axisValue(max), axis === '%' ? '%' : '₽');
  const scale = (amount: number) => y.scale(axisValue(amount));
  const x = (timestamp: string) => (1000 * (Date.parse(timestamp) - start)) / (DAY * total);
  const interval = displayInterval(span * DAY, step * DAY);
  const time = (p: (typeof points)[number]) => Date.parse(p.timestamp);
  const plotted = sampleSeries(windowPoints, interval, time, (p) => Number(p.equity));
  const extend = ' H' + (1000 * (visibleEnd - start)) / (DAY * total);
  const line = (key: 'equity' | 'benchmark_equity') =>
    plotted
      .map((point, index) => {
        const px = x(point.timestamp),
          py = scale(Number(point[key]));
        return index === 0 ? `M${px} ${py}` : `H${px}V${py}`;
      })
      .join(' ') + extend;
  const maxDrawdown = Math.max(...windowPoints.map((p) => Math.abs(Number(p.drawdown_pct))), 0);
  const depth = Math.min(100, Math.ceil(maxDrawdown / 10) * 10 + 10);
  const drawdown =
    sampleSeries(windowPoints, interval, time, (p) => Number(p.drawdown_pct), 'peak')
      .map((point, index) => {
        const px = x(point.timestamp);
        const py = (300 * Math.abs(Number(point.drawdown_pct))) / depth;
        return index === 0 ? `M${px} ${py}` : `H${px}V${py}`;
      })
      .join(' ') + extend;
  return {
    windowPoints,
    plotted,
    path: line('equity'),
    benchmarkPath: benchmark ? line('benchmark_equity') : '',
    scale,
    labelsY: y.labels,
    grid: y.grid,
    drawdown,
    depth,
  };
}
