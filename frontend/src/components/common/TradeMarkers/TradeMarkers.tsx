import { useState, useRef, useEffect } from 'react';
import type { Result, Trade } from '@/types';
import { cn, tradeDay, sampleCurve } from '@/utils';
import s from './TradeMarkers.module.css';

export function TradeMarkers({
  trades,
  result,
  points,
  mode,
  first,
  span,
  total,
  active,
  onSelect,
}: {
  result: Result;
  trades: Trade[];
  points: [number, number][];
  mode: string;
  first: number;
  span: number;
  total: number;
  active: Trade | null;
  onSelect: (trade: Trade) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: 300 });
  useEffect(() => {
    if (!container.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const [hovered, setHovered] = useState<Trade | null>(null);
  const start = Date.parse(result.period.slice(0, 10));
  const placed: { x: number; y: number }[] = [];
  const markers = trades.map((trade, index) => {
    const fraction = tradeDay(trade, first) / span;
    if (fraction < 0 || fraction > 1) return null;
    const buy = trade.side === 'Покупка';
    const sample = sampleCurve(result, points, (1000 * tradeDay(trade, start)) / total, mode);
    const x = fraction * size.width;
    const anchor = (sample.y * size.height) / 300;
    // Keep the tip on the curve. Only stack orders that share the same space.
    const direction = buy ? 1 : -1;
    let y = anchor + direction * 4;
    while (placed.some((p) => Math.abs(p.x - x) < 12 && Math.abs(p.y - y) < 9)) {
      y += direction * 12;
    }
    placed.push({ x, y });
    const { time, ticker, side, quantity, price } = trade;
    const highlighted = (hovered ?? active) === trade;
    return (
      <button
        key={index}
        type="button"
        aria-label={`Открыть сделку ${ticker} ${side} ${time}`}
        aria-current={highlighted}
        className={cn(s.marker, buy ? s.green : s.red, highlighted && s.highlight)}
        style={{ left: x, top: y }}
        onMouseEnter={() => setHovered(trade)}
        onMouseLeave={() => setHovered(null)}
        onFocus={() => setHovered(trade)}
        onBlur={() => setHovered(null)}
        onClick={() => {
          setHovered(null);
          onSelect(trade);
        }}
      >
        <span aria-hidden="true" className={cn(s.triangle, !buy && s.down)} />
        {highlighted && (
          <span
            role="tooltip"
            className={s.tradeTip}
            style={{
              [x > size.width / 2 ? 'right' : 'left']: 0,
              [y > size.height / 2 ? 'bottom' : 'top']: 'var(--space-5-5)',
            }}
          >
            {time} МСК
            <br />
            {ticker} · {side}
            <br />
            {quantity.split('/')[0]?.trim()} шт. × {price} ₽
          </span>
        )}
      </button>
    );
  });
  return (
    <div ref={container} className={s.markers}>
      {markers}
    </div>
  );
}
