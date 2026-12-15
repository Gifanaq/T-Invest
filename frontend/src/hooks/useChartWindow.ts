import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result, Trade } from '@/types';
import { DAY, MIN_DAYS, dateFormat, pointerFraction, tradeDay } from '@/utils';
export function useChartWindow(result: Result) {
  const [start, end] = result.period.split(' — ').map(Date.parse) as [number, number];
  const total = (end - start) / DAY;
  const [{ period, position, span }, setWindow] = useState({
    period: 'Весь период',
    position: 0,
    span: total,
  });
  const limit = total - span;
  const svgRef = useRef<SVGSVGElement>(null);
  const focusTrade = (trade: Trade) => {
    const day = tradeDay(trade, start);
    setWindow((current) => {
      const days = Math.min(30, current.span);
      return {
        period: 'Свой масштаб',
        span: days,
        position: Math.max(0, Math.min(total - days, day - Math.floor(days / 2))),
      };
    });
    svgRef.current?.scrollIntoView?.({ block: 'center' });
  };
  const move = (day: number) =>
    setWindow({ period, span, position: Math.max(0, Math.min(limit, Math.round(day))) });
  const select = (value: string) => {
    const from = new Date(end);
    from.setUTCMonth(from.getUTCMonth() - (value === 'Год' ? 12 : 3));
    const days = value === 'Весь период' ? total : Math.min(total, (end - from.getTime()) / DAY);
    setWindow({ period: value, position: total - days, span: days });
  };
  const zoom = useCallback(
    (factor: number, anchor = 0.5) => {
      setWindow((current) => {
        const days = Math.max(MIN_DAYS, Math.min(total, Math.round(current.span * factor)));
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
    if (!svg) return;
    const scaleBy = (factor: number, x: number) => {
      const previous = wheelSpan.current;
      const base = previous !== null && Math.round(previous) === span ? previous : span;
      const next = Math.min(total, Math.max(MIN_DAYS, base * factor));
      wheelSpan.current = next;
      zoom(next / span, pointerFraction(svg, x));
    };
    const wheel = (event: WheelEvent) => {
      if (event.metaKey || !event.deltaY) return;
      const pinch = event.ctrlKey;
      if (!pinch && ((event.deltaY > 0 && !limit) || (event.deltaY < 0 && span === MIN_DAYS)))
        return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 100 : 1);
      const step = pinch ? delta / 100 : (Math.log(1.25) * delta) / 100;
      scaleBy(Math.exp(Math.max(-1, Math.min(1, step))), event.clientX);
    };
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => svg.removeEventListener('wheel', wheel);
  }, [zoom, limit, span, total]);

  // Safari sends a cumulative scale through native gesture events.
  const gesture = useRef<{ scale: number; anchor: number } | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const startGesture = (event: Event) => {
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
      const days = Math.max(MIN_DAYS, Math.min(total, Math.round(span * factor)));
      if (days !== span) {
        zoom(days / span, current.anchor);
        current.scale *= span / days;
      }
    };
    const endGesture = () => {
      gesture.current = null;
    };
    svg.addEventListener('gesturestart', startGesture, { passive: false });
    svg.addEventListener('gesturechange', changeGesture, { passive: false });
    svg.addEventListener('gestureend', endGesture);
    return () => {
      svg.removeEventListener('gesturestart', startGesture);
      svg.removeEventListener('gesturechange', changeGesture);
      svg.removeEventListener('gestureend', endGesture);
    };
  }, [zoom, span, total]);
  const first = start + position * DAY;
  const range = dateFormat.format(first) + ' — ' + dateFormat.format(first + span * DAY);
  const labels =
    limit === 0
      ? result.xLabels
      : Array.from({ length: 5 }, (_, i) =>
          dateFormat.format(first + (span * DAY * i) / 4).slice(0, 5),
        );
  // Mock chart coordinates cover the entire run from 0 to 1000.
  const viewBox = `${(1000 * position) / total} 0 ${(1000 * span) / total} 300`;
  return {
    period,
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
    first,
    total,
  };
}
