import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result, Trade } from '@/types';
import { DAY, MIN_DAYS, dateFormat, pointerFraction, tradeDay } from '@/utils';
import { chartStep, dateTimeFormat, isIntraday } from '@/utils/chart';
export function useChartWindow(
  result: Result,
  start = Date.parse(result.equityCurve[0]?.timestamp ?? result.raw.period_start),
  end = Date.parse(result.equityCurve.at(-1)?.timestamp ?? result.raw.period_end),
  onLeave?: () => void,
) {
  const intraday = isIntraday(result);
  const step = chartStep(result) / DAY;
  const minSpan = intraday ? step : MIN_DAYS;
  const formatTimestamp = (intraday ? dateTimeFormat : dateFormat).format;
  const total = Math.max(step, (end - start) / DAY || step);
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
      const days = Math.min(intraday ? 1 : 30, current.span);
      return {
        period: 'Свой масштаб',
        span: days,
        position: Math.max(
          0,
          Math.min(total - days, day - (intraday ? days / 2 : Math.floor(days / 2))),
        ),
      };
    });
    svgRef.current?.scrollIntoView?.({ block: 'center' });
  };
  const move = (day: number) =>
    setWindow({ period, span, position: Math.max(0, Math.min(limit, day)) });
  const monthsBack = (months: number) => {
    const from = new Date(end);
    const day = from.getUTCDate();
    from.setUTCMonth(from.getUTCMonth() - months, 1);
    const lastDay = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 0));
    from.setUTCDate(Math.min(day, lastDay.getUTCDate()));
    return (end - from.getTime()) / DAY;
  };
  const quarter = monthsBack(3);
  const periods = new Map<string, number>([['Весь период', total]]);
  const year = monthsBack(12);
  if (year < total) periods.set('Год', year);
  if (quarter < total) periods.set('3 мес', quarter);
  else {
    if (total > 7 && minSpan <= 7) periods.set('Неделя', 7);
    if (total > 1 && intraday) periods.set('День', 1);
  }
  const select = (value: string) => {
    const days = periods.get(value);
    if (days === undefined) return;
    setWindow({ period: value, position: total - days, span: days });
  };
  const zoom = useCallback(
    (factor: number, anchor = 0.5) => {
      setWindow((current) => {
        const days = Math.max(
          Math.min(minSpan, total),
          Math.min(total, Math.round((current.span * factor) / step) * step),
        );
        if (days === current.span) return current;
        const left = Math.round((current.position + (current.span - days) * anchor) / step) * step;
        return {
          period: days === total ? 'Весь период' : 'Свой масштаб',
          span: days,
          position: Math.max(0, Math.min(total - days, left)),
        };
      });
    },
    [total, minSpan, step],
  );
  // Keep fractional days between small trackpad events, even at high zoom.
  const wheelSpan = useRef<number | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    const plot = plotRef.current;
    if (!svg || !plot) return;
    const scaleBy = (factor: number, x: number) => {
      const previous = wheelSpan.current;
      const base =
        previous !== null && Math.round(previous / step) * step === span ? previous : span;
      const next = Math.min(total, Math.max(Math.min(minSpan, total), base * factor));
      wheelSpan.current = next;
      zoom(next / span, pointerFraction(svg, x));
    };
    const wheel = (event: WheelEvent) => {
      if (!(event.target instanceof SVGElement)) return;
      if (total <= minSpan || event.metaKey || !event.deltaY) return;
      const pinch = event.ctrlKey;
      if (
        !pinch &&
        ((event.deltaY > 0 && !limit) || (event.deltaY < 0 && span <= Math.min(minSpan, total)))
      )
        return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 100 : 1);
      const step = pinch ? delta / 100 : (Math.log(1.25) * delta) / 100;
      scaleBy(Math.exp(Math.max(-1, Math.min(1, step))), event.clientX);
    };
    plot.addEventListener('wheel', wheel, { passive: false });
    return () => plot.removeEventListener('wheel', wheel);
  }, [zoom, limit, span, total, minSpan, step]);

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
      const days = Math.max(
        Math.min(minSpan, total),
        Math.min(total, Math.round((span * factor) / step) * step),
      );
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
  }, [zoom, span, total, minSpan, step]);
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
  const range =
    formatTimestamp(first) + ' — ' + formatTimestamp(visibleEnd) + (intraday ? ' МСК' : '');
  const tickCount = Math.min(4, Math.floor(span / step));
  const labels = Array.from({ length: end === start ? 1 : tickCount + 1 }, (_, i) => {
    const time = first + ((visibleEnd - first) * i) / Math.max(1, tickCount);
    return intraday && span <= 7
      ? dateTimeFormat.format(time).replace(/\.\d{4},?/, '')
      : dateFormat.format(time).slice(0, span > 365 ? 10 : 5);
  });
  const viewBox = `${(1000 * position) / total} 0 ${(1000 * span) / total} 300`;
  return {
    period,
    periods: [...periods.keys()],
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
    step,
    minSpan,
    formatTimestamp,
    intraday,
  };
}
