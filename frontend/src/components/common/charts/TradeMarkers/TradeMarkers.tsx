import { useState, useRef, useEffect } from 'react';

import type { Result, Trade } from '@/types';
import { tradeDay, sampleCurve } from '@/utils/charts';
import { cn } from '@/utils/cn';

import symbol from '../styles/TradeSymbol.module.css';
import s from './TradeMarkers.module.css';

const GROUP_WIDTH = 48;

export function TradeMarkers({
  trades,
  result,
  first,
  span,
  scale,
  active,
  onSelect,
  closeAt,
  onHover,
}: {
  result: Result;
  trades: Trade[];
  first: number;
  span: number;
  scale: (amount: number) => number;
  active: Trade | null;
  onSelect: (trade: Trade) => void;
  closeAt?: (time: number) => number | null;
  onHover?: (trade: Trade | null) => void;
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
  const hover = (trade: Trade | null) => {
    setHovered(trade);
    onHover?.(trade);
  };
  const [open, setOpen] = useState<Trade | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    popup.current?.querySelector('button')?.focus();
    const dismiss = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !popup.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(null);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  type Group = { x: number; y: number; trades: Trade[]; buy: boolean };
  const grouped: Group[] = [];
  const latest = new Map<boolean, Group>();
  trades.forEach((trade) => {
    const fraction = tradeDay(trade, first) / span;
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return;
    const buy = trade.side === 'Покупка';
    const price = Number(trade.price.replace(',', '.'));
    if (closeAt && (trade.status === 'Отклонена' || !Number.isFinite(price) || price <= 0)) return;
    const time = Date.parse(trade.timestamp);
    const value = closeAt ? closeAt(time) : sampleCurve(result.equityCurve, time)?.equity;
    if (closeAt && value == null) return;
    const x = fraction * size.width;
    const anchor = value == null ? size.height / 2 : (scale(Number(value)) * size.height) / 300;
    if (!Number.isFinite(anchor)) return;
    // Both charts provide time-ordered trades, in ascending or descending order.
    // Compare with the first marker, so a dense chain cannot swallow the entire chart.
    const existing = latest.get(buy);
    if (existing && Math.abs(existing.x - x) < GROUP_WIDTH) {
      existing.trades.push(trade);
    } else {
      const group = { x, y: anchor, trades: [trade], buy };
      grouped.push(group);
      latest.set(buy, group);
    }
  });
  const markers = grouped.map(({ x, y, trades: group, buy }, index) => {
    const selected = group.find((trade) => trade === (hovered ?? active)) ?? group[0];
    if (!selected) return null;
    const trade = selected;
    const { time, ticker, side, quantity, price } = trade;
    const highlighted = (hovered ?? active) === trade;
    const expanded = group.length > 1 && open === group[0];
    const popupWidth = Math.min(290, size.width);
    const popupLeft = Math.max(0, Math.min(x - popupWidth / 2, size.width - popupWidth));
    return (
      <div
        key={index}
        className={cn(
          s.anchor,
          buy ? s.green : s.red,
          highlighted && s.active,
          expanded && s.expanded,
        )}
        style={{ left: x, top: y + (buy ? 11 : -11) }}
      >
        <button
          ref={expanded ? trigger : undefined}
          type="button"
          aria-label={
            group.length > 1
              ? `Выбрать сделку: ${group.length}, ${ticker} ${side}`
              : closeAt
                ? `${side} ${ticker} ${time} МСК`
                : `Открыть сделку ${ticker} ${side} ${time}`
          }
          aria-current={highlighted}
          aria-expanded={group.length > 1 ? expanded : undefined}
          aria-haspopup={group.length > 1 ? 'dialog' : undefined}
          className={cn(s.marker, buy ? s.green : s.red, highlighted && s.highlight)}
          onPointerEnter={() => hover(trade)}
          onPointerLeave={() => hover(null)}
          onFocus={() => hover(trade)}
          onBlur={() => hover(null)}
          onClick={() => {
            hover(null);
            if (group.length > 1) {
              setOpen(expanded ? null : (group[0] ?? null));
            } else onSelect(trade);
          }}
        >
          <span aria-hidden="true" className={cn(symbol.triangle, !buy && symbol.down)} />
          {group.length > 1 && (
            <span className={s.count} style={{ [x > size.width - 40 ? 'right' : 'left']: '100%' }}>
              {group.length}
            </span>
          )}
          {highlighted && !expanded && (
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
        {expanded && (
          <div
            ref={popup}
            role="dialog"
            aria-label="Выберите сделку"
            className={s.chooser}
            style={{
              width: popupWidth,
              left: popupLeft - x + 6,
              [y > size.height / 2 ? 'bottom' : 'top']: 12,
            }}
          >
            {group.map((item, itemIndex) => (
              <button
                type="button"
                key={itemIndex}
                className={s.choice}
                onClick={() => {
                  trigger.current?.focus();
                  setOpen(null);
                  onSelect(item);
                }}
              >
                {item.time} МСК · {item.ticker} · {item.side} ·{' '}
                {item.quantity.split('/')[0]?.trim()} шт. × {item.price} ₽
              </button>
            ))}
          </div>
        )}
      </div>
    );
  });
  return (
    <div ref={container} className={s.markers}>
      {markers}
    </div>
  );
}
