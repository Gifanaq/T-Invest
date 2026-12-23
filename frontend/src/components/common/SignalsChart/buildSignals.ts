import { chartScale } from '@/utils/chartScale';
import type { Result } from '@/types';
import { chartStep } from '@/utils/chart';

const indicators = [
  ['mean', 'Скользящая средняя', 'var(--color-primary)'],
  ['lower_band', 'Нижняя граница', 'var(--color-success)'],
  ['upper_band', 'Верхняя граница', 'var(--color-danger)'],
  ['sma_fast', 'Быстрая средняя', 'var(--color-primary)'],
  ['sma_slow', 'Медленная средняя', 'var(--color-warning)'],
] as const;

const numeric = (value: unknown) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function prepareSignals(result: Result, ticker: string) {
  const data = (result.indicators[ticker] ?? [])
    .map((row) => ({
      time: Date.parse(String(row.timestamp ?? row.time ?? row.date)),
      row,
    }))
    .filter((p) => Number.isFinite(p.time))
    .sort((a, b) => a.time - b.time);
  const start = data[0]?.time ?? Date.parse(result.raw.period_start);
  const end = data.at(-1)?.time ?? Date.parse(result.raw.period_end);
  const trades = result.trades.filter((t) => t.ticker === ticker && t.status !== 'Отклонена');
  const available = indicators.filter(([name]) => data.some((p) => numeric(p.row[name]) !== null));
  const strategy = result.raw.passport_config.strategy;
  const threshold = strategy.name === 'mean_reversion' ? Number(strategy.z_score_threshold) : 0;
  const hasScore = data.some((p) => numeric(p.row.z_score) !== null);
  return { data, start, end, trades, available, threshold, hasScore, step: chartStep(result) };
}

export function buildSignals(
  source: ReturnType<typeof prepareSignals>,
  first: number,
  last: number,
  showIndicators: boolean,
  showTrades: boolean,
) {
  const { data, start, end, trades, available, threshold, hasScore } = source;
  const total = Math.max(source.step, end - start);
  const x = (time: number) => (1000 * (time - start)) / total;
  const visible = data.filter((p) => p.time >= first && p.time <= last);
  // A line crossing a window edge can be visible even between trading sessions.
  const edges = [first, last].map((time) => {
    const index = data.findIndex((p) => p.time >= time);
    const a = data[index - 1],
      b = data[index];
    if (!a || !b || b.time === time) return null;
    return { a, b, fraction: (time - a.time) / (b.time - a.time) };
  });
  const values = (name: string) => {
    const points = visible.map((p) => numeric(p.row[name])).filter((v): v is number => v !== null);
    for (const edge of edges) {
      if (!edge) continue;
      const a = numeric(edge.a.row[name]),
        b = numeric(edge.b.row[name]);
      if (a !== null && b !== null) points.push(a + (b - a) * edge.fraction);
    }
    return points;
  };
  const series: (readonly [string, string, string])[] = [
    ['close', 'Цена закрытия', 'var(--color-text)'],
    ...(showIndicators ? available : []),
  ];
  const prices = series.flatMap(([name]) => values(name));
  if (showTrades)
    for (const trade of trades) {
      const time = Date.parse(trade.timestamp);
      if (!(time >= first && time <= last)) continue;
      const value = Number(trade.price.replace(',', '.'));
      if (Number.isFinite(value) && value > 0) prices.push(value);
    }
  const low = prices.length ? Math.min(...prices) : 0;
  const high = prices.length ? Math.max(...prices) : 1;
  const { scale, labels, grid } = chartScale(low, high, '₽');
  const scores = values('z_score');
  const extent = Math.max(threshold, ...scores.map(Math.abs), 1) * 1.12;
  const zScale = (value: number) => 150 - (150 * value) / extent;
  const path = (name: string, y: (value: number) => number) => {
    let open = false;
    return data
      .map((p) => {
        const value = numeric(p.row[name]);
        if (value === null) {
          open = false;
          return '';
        }
        const command = open ? 'L' : 'M';
        open = true;
        return command + x(p.time) + ' ' + y(value);
      })
      .join(' ');
  };
  return {
    visible,
    trades,
    scale,
    zScale,
    threshold,
    hasIndicators: !!(available.length || hasScore),
    labels,
    grid,
    lines: series.map(([name, label, color]) => ({ name, label, color, d: path(name, scale) })),
    score: showIndicators && hasScore ? path('z_score', zScale) : null,
  };
}
export { numeric };
