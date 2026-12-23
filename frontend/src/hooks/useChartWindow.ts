import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result, Trade } from '@/types';
import { DAY, MIN_DAYS, dateFormat, pointerFraction, tradeDay } from '@/utils';
export function useChartWindow(
  result: Result,
  start = Date.parse(result.equityCurve[0]?.timestamp ?? result.raw.period_start),
  end = Date.parse(result.equityCurve.at(-1)?.timestamp ?? result.raw.period_end),
  onLeave?: () => void,
) {
  const total = Math.max(1, (end - start) / DAY || 1);
  const [{ period, position, span }, setWindow] = useState({
    period: 'Весь период',
    position: 0,
    span: total,
  });
  const limit = total - span;
  const svgRef = useRef<SVGSVGElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const focusTrade = (trade: Trade) => {
    const day = tradeDay(trade, start);
    setWindow((current) => {
      const days = Math.min(30, current.span);
      return {
        period: 'Свой масштаб',
        span: Math.max(1, days),
        position: Math.max(0, Math.min(total - days, day - Math.floor(days / 2))),
      };
    });
    svgRef.current?.scrollIntoView?.({ block: 'center' });
  };
  const move = (day: number) =>
    setWindow({ period, span, position: Math.max(0, Math.min(limit, day)) });
  const select = (value: string) => {
    const from = new Date(end);
    from.setUTCMonth(from.getUTCMonth() - (value === 'Год' ? 12 : 3));
    const days =
      value === 'Весь период' ? total : Math.max(1, Math.min(total, (end - from.getTime()) / DAY));
    setWindow({ period: value, position: total - days, span: days });
  };
  const zoom = useCallback(
    (factor: number, anchor = 0.5) => {
      setWindow((current) => {
        const days = Math.max(
          Math.min(MIN_DAYS, total),
          Math.min(total, Math.round(current.span * factor)),
        );
        if (days === current.span) return current;
        const left = Math.round(current.position + (current.span - days) * anchor);
        return {
          period: days === total ? 'Весь период' : 'Свой масштаб',
          span: days,
          position: Math.max(0, Math.min(total - days, left)),
        };
      });
    },
    [total],
  );
  // Keep fractional days between small trackpad events, even at high zoom.
  const wheelSpan = useRef<number | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    const plot = plotRef.current;
    if (!svg || !plot) return;
    const scaleBy = (factor: number, x: number) => {
      const previous = wheelSpan.current;
      const base = previous !== null && Math.round(previous) === span ? previous : span;
      const next = Math.min(total, Math.max(Math.min(MIN_DAYS, total), base * factor));
      wheelSpan.current = next;
      zoom(next / span, pointerFraction(svg, x));
    };
    const wheel = (event: WheelEvent) => {
      if (!(event.target instanceof SVGElement)) return;
      if (total <= MIN_DAYS || event.metaKey || !event.deltaY) return;
      const pinch = event.ctrlKey;
      if (
        !pinch &&
        ((event.deltaY > 0 && !limit) || (event.deltaY < 0 && span <= Math.min(MIN_DAYS, total)))
      )
        return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 100 : 1);
      const step = pinch ? delta / 100 : (Math.log(1.25) * delta) / 100;
      scaleBy(Math.exp(Math.max(-1, Math.min(1, step))), event.clientX);
    };
    plot.addEventListener('wheel', wheel, { passive: false });
    return () => plot.removeEventListener('wheel', wheel);
  }, [zoom, limit, span, total]);

  // Safari sends a cumulative scale through native gesture events.
  const gesture = useRef<{ scale: number; anchor: number } | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    const plot = plotRef.current;
    if (!svg || !plot) return;
    const startGesture = (event: Event) => {
      if (!(event.target instanceof SVGElement)) return;
      event.preventDefault();
      const x = (event as MouseEvent).clientX;
      gesture.current = { scale: 1, anchor: Number.isFinite(x) ? pointerFraction(svg, x) : 0.5 };
    };
    const changeGesture = (event: Event) => {
      const current = gesture.current;
      const { scale } = event as Event & { scale: number };
      if (!current || !(scale > 0)) return;
      event.preventDefault();
      const factor = current.scale / scale;
      const days = Math.max(Math.min(MIN_DAYS, total), Math.min(total, Math.round(span * factor)));
      if (days !== span) {
        zoom(days / span, current.anchor);
        current.scale *= span / days;
      }
    };
    const endGesture = () => {
      gesture.current = null;
    };
    plot.addEventListener('gesturestart', startGesture, { passive: false });
    plot.addEventListener('gesturechange', changeGesture, { passive: false });
    plot.addEventListener('gestureend', endGesture);
    return () => {
      plot.removeEventListener('gesturestart', startGesture);
      plot.removeEventListener('gesturechange', changeGesture);
      plot.removeEventListener('gestureend', endGesture);
    };
  }, [zoom, span, total]);
  const first = start + position * DAY;
  const drag = useRef<{ id: number; x: number; day: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const interaction: React.SVGProps<SVGSVGElement> = {
    onPointerLeave: (event) => {
      if (event.pointerType !== 'touch') {
        setCursor(null);
        onLeave?.();
      }
    },
    onPointerCancel: () => setCursor(null),
    onDoubleClick: () => select('Весь период'),
    onPointerDown: (event) => {
      setCursor(pointerFraction(event.currentTarget, event.clientX));
      if (!limit || event.button !== 0 || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, day: position };
    },
    onPointerMove: (event) => {
      setCursor(pointerFraction(event.currentTarget, event.clientX));
      const origin = drag.current;
      if (!origin || origin.id !== event.pointerId) return;
      move(
        origin.day +
          ((origin.x - event.clientX) * span) / event.currentTarget.getBoundingClientRect().width,
      );
    },
    onLostPointerCapture: () => {
      drag.current = null;
    },
  };
  const visibleEnd = Math.min(end, first + span * DAY);
  const range = dateFormat.format(first) + ' — ' + dateFormat.format(visibleEnd);
  const labels = Array.from(
    { length: end === start ? 1 : Math.min(5, Math.floor(span) + 1) },
    (_, i) =>
      dateFormat
        .format(first + ((visibleEnd - first) * i) / Math.max(1, Math.min(4, Math.floor(span))))
        .slice(0, span > 365 ? 10 : 5),
  );
  const viewBox = `${(1000 * position) / total} 0 ${(1000 * span) / total} 300`;
  return {
    period,
    cursor,
    setCursor,
    interaction,
    select,
    position,
    limit,
    span,
    move,
    labels,
    range,
    viewBox,
    zoom,
    focusTrade,
    svgRef,
    plotRef,
    first,
    visibleEnd,
    total,
  };
}
