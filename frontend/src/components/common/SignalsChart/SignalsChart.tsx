import { useState } from 'react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend } from '@/components/common/ChartLegend';
import type { Result, Trade, TradeSelection } from '@/types';
import { Card } from '@/components/ui/Card';
import s from './SignalsChart.module.css';

type Props = {
  result: Result;
  selection: TradeSelection | null;
  onHover: (trade: Trade | null) => void;
  onSelect: (trade: Trade) => void;
};

const numeric = (value: unknown) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function SignalsChart({ result, selection, onHover, onSelect }: Props) {
  const [showTrades, setShowTrades] = useState(true);
  const [ticker, setTicker] = useState(result.tickers[0] ?? '');
  const [showIndicators, setShowIndicators] = useState(true);
  const [previous, setPrevious] = useState(selection);
  if (previous !== selection) {
    setPrevious(selection);
    if (selection?.target === 'chart') {
      setTicker(selection.trade.ticker);
      setShowTrades(true);
    }
  }
  const rows = result.indicators[ticker] ?? [];
  const data = rows
    .map((row) => {
      const rawTime = row.timestamp ?? row.time ?? row.date;
      const time = typeof rawTime === 'string' ? Date.parse(rawTime) : NaN;
      const close = numeric(row.close);
      const indicators = Object.entries(row)
        .filter(([key]) => !['timestamp', 'time', 'date', 'close'].includes(key))
        .map(([key, value]) => [key, numeric(value)] as const);
      return { time, close, indicators };
    })
    .filter((row) => Number.isFinite(row.time));
  const zValues = data.flatMap((row) =>
    row.indicators.filter(([name]) => name === 'z_score').map(([, v]) => Math.abs(v ?? 0)),
  );
  const zExtent = Math.max(1, ...zValues);
  const allValues = data
    .flatMap((row) => [
      row.close,
      ...(showIndicators
        ? row.indicators.filter(([name]) => name !== 'z_score').map(([, value]) => value)
        : []),
    ])
    .filter((v): v is number => v !== null);
  const min = allValues.length ? Math.min(...allValues) : 0;
  const max = allValues.length ? Math.max(...allValues) : 1;
  const span = max - min || Math.abs(max) * 0.02 || 1;
  const start = data[0]?.time ?? 0;
  const duration = (data[data.length - 1]?.time ?? start) - start || 1;
  const xy = (time: number, value: number) =>
    [20 + ((time - start) / duration) * 960, 220 - ((value - min) / span) * 200] as const;
  const seriesNames = [
    ...new Set(
      data.flatMap((point) =>
        point.indicators.filter(([, value]) => value !== null).map(([name]) => name),
      ),
    ),
  ];
  const colors = [
    'var(--color-primary)',
    'var(--color-warning)',
    'var(--color-success)',
    'var(--color-danger)',
  ];
  const trades = result.trades.filter(
    (trade) => trade.ticker === ticker && Number.isFinite(Date.parse(trade.timestamp)),
  );
  const byTime = new Map(data.map((point) => [point.time, point]));
  const offsets = new Map<number, number>();
  const pathFor = (name: string | null) => {
    let path = '';
    let open = false;
    for (const point of data) {
      const value =
        name === null ? point.close : (point.indicators.find(([key]) => key === name)?.[1] ?? null);
      if (value === null) {
        open = false;
        continue;
      }
      const [x, priceY] = xy(point.time, value);
      const y = name === 'z_score' ? 120 - (value / zExtent) * 100 : priceY;
      path += `${open ? 'L' : 'M'}${x},${y}`;
      open = true;
    }
    return path;
  };
  return (
    <Card as="section" heading="Сигналы стратегии" meta={<span>{result.title}</span>}>
      <div className={s.controls}>
        <SegmentedControl
          label="Тикер"
          options={result.tickers}
          active={[ticker]}
          select={setTicker}
        />
        <SegmentedControl
          label="Сделки"
          options={['Маркеры']}
          active={showTrades ? ['Маркеры'] : []}
          select={() => setShowTrades((value) => !value)}
        />
        {seriesNames.length > 0 && (
          <SegmentedControl
            label="Показать"
            options={['Индикаторы']}
            active={showIndicators ? ['Индикаторы'] : []}
            select={() => setShowIndicators((value) => !value)}
          />
        )}
      </div>
      <svg
        className={s.signals}
        role="img"
        aria-label={`Сигналы ${ticker}`}
        viewBox="0 0 1000 240"
        preserveAspectRatio="none"
      >
        {data.length === 0 && (
          <text x="500" y="125" textAnchor="middle" fill="var(--color-text-muted)">
            Нет данных для графика
          </text>
        )}
        {data.length === 1 && data[0]?.close != null && (
          <circle cx="20" cy={xy(data[0].time, data[0].close)[1]} r="4" fill="var(--color-text)" />
        )}
        {data.length > 0 && (
          <path
            d={pathFor(null)}
            fill="none"
            stroke="var(--color-text)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {showIndicators &&
          seriesNames.map((name, index) => (
            <path
              key={name}
              d={pathFor(name)}
              fill="none"
              stroke={colors[index % colors.length]}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        {showTrades &&
          trades.map((trade, i) => {
            const time = Date.parse(trade.timestamp);
            const point = byTime.get(time);
            if (!point) return null;
            const price = point.close;
            if (price === null) return null;
            const [x, y] = xy(point.time, price);
            const active = selection?.trade === trade;
            const side = trade.side;
            const slot = offsets.get(time) ?? 0;
            offsets.set(time, slot + 1);
            return (
              <g
                transform={`translate(0 ${slot * 14 * (y > 120 ? -1 : 1)})`}
                key={`${trade.timestamp}-${trade.ticker}-${i}`}
                role="button"
                tabIndex={0}
                aria-label={`${side} ${trade.ticker} ${trade.time} МСК`}
                onPointerEnter={() => onHover(trade)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(trade)}
                onBlur={() => onHover(null)}
                onClick={() => onSelect(trade)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') onSelect(trade);
                }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 7 : 5}
                  fill={side === 'Покупка' ? 'var(--color-success)' : 'var(--color-danger)'}
                />
                <circle cx={x} cy={y} r="7" fill="transparent" />
              </g>
            );
          })}
      </svg>
      <ChartLegend
        items={[
          [`Цена закрытия · ${ticker}`, 'var(--color-text)'],
          ...(showIndicators
            ? seriesNames.map(
                (name, i) =>
                  [
                    name === 'z_score' ? `Z-score (±${zExtent.toFixed(2)})` : name,
                    colors[i % colors.length],
                  ] as [string, string],
              )
            : []),
          ['Покупка', 'var(--color-success)'],
          ['Продажа', 'var(--color-danger)'],
        ]}
      />
    </Card>
  );
}
