import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend } from '@/components/common/ChartLegend';
import { useRef, useImperativeHandle, useState, useMemo } from 'react';
import type { Result, Trade, TradeSelection } from '@/types';
import { useChartWindow, useChartLayers } from '@/hooks';
import {
  cn,
  sampleCurve,
  capitalSummary,
  DAY,
  MIN_DAYS,
  dateFormat,
  pointerFraction,
} from '@/utils';
import { TradeMarkers } from '@/components/common/TradeMarkers';
import { PixelIcon } from '@/components/ui/PixelIcon';
import { Card } from '@/components/ui/Card';
import s from './EquityChart.module.css';

export function EquityChart({
  trades,
  chartRef,
  result: r,
  selection,
  hover,
  onSelect,
}: {
  result: Result;
  trades: Trade[];
  chartRef: React.Ref<(trade: Trade) => void>;
  selection: TradeSelection | null;
  hover: Trade | null;
  onSelect: (trade: Trade) => void;
}) {
  const {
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
  } = useChartWindow(r);
  const drag = useRef<{ id: number; x: number; day: number } | null>(null);
  const [axis, setAxis] = useState('₽');
  const [mode, setMode] = useState('Ступени');
  const { visible, toggle } = useChartLayers();
  const layers = ['Просадка', 'Капитал', 'Сделки', 'Бенчмарк'];
  const [cursor, setCursor] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<TradeSelection | null>(null);
  const selectedTrade =
    selection?.target === 'chart' && selection !== dismissed ? selection.trade : null;
  useImperativeHandle(chartRef, () => (trade: Trade) => {
    setCursor(null);
    if (!visible('Сделки')) toggle('Сделки');
    focusTrade(trade);
  });
  const points = r.equityCurve;
  const benchmark = visible('Бенчмарк');
  const { path, benchmarkPath, scale, labelsY, drawdown } = useMemo(() => {
    const start = Date.parse(points[0]?.timestamp ?? r.raw.period_start);
    const values = points.flatMap((p) =>
      benchmark ? [Number(p.equity), Number(p.benchmark_equity)] : [Number(p.equity)],
    );
    const min = Math.min(...values, r.initialCapital);
    const max = Math.max(...values, r.initialCapital);
    const padding = (max - min || r.initialCapital * 0.02 || 1) * 0.1;
    const low = min - padding,
      high = max + padding;
    const scale = (amount: number) => (300 * (high - amount)) / (high - low);
    const x = (timestamp: string) => (1000 * (Date.parse(timestamp) - start)) / (DAY * total);
    const line = (key: 'equity' | 'benchmark_equity') =>
      points
        .map((point, index) => {
          const px = x(point.timestamp),
            py = scale(Number(point[key]));
          return index === 0 ? `M${px} ${py}` : mode === 'Линия' ? `L${px} ${py}` : `H${px}V${py}`;
        })
        .join(' ');
    const labelsY = Array.from({ length: 4 }, (_, i) => {
      const amount = high - ((high - low) * i) / 3;
      return axis === '₽'
        ? groupDigits(amount.toLocaleString('ru-RU', { maximumFractionDigits: 2 }))
        : ((amount / r.initialCapital - 1) * 100).toFixed(2).replace('.', ',') + '%';
    });
    const depth = Math.max(...points.map((p) => Math.abs(Number(p.drawdown_pct))), 0);
    const drawdown = depth
      ? 'M0 300 ' +
        points
          .map(
            (p) =>
              'L' + x(p.timestamp) + ' ' + (300 - (70 * Math.abs(Number(p.drawdown_pct))) / depth),
          )
          .join(' ') +
        ' V300 Z'
      : '';
    return {
      path: line('equity'),
      benchmarkPath: line('benchmark_equity'),
      scale,
      labelsY,
      drawdown,
    };
  }, [points, r.initialCapital, r.raw.period_start, total, axis, mode, benchmark]);
  const ticks = labels.map((label, index) => {
    const fraction = index / Math.max(1, labels.length - 1);
    return { label, fraction, x: (1000 * (position + span * fraction)) / total };
  });
  const sample = cursor === null ? null : sampleCurve(points, first + cursor * span * DAY);
  const sampleX = sample
    ? Math.max(0, Math.min(100, ((Date.parse(sample.timestamp) - first) / (span * DAY)) * 100))
    : 0;
  const legend: [string, string][] = [['Equity', 'var(--color-text)']];
  if (!points.length)
    return <Card heading="Капитал портфеля">Нет данных о стоимости портфеля.</Card>;
  if (benchmark) legend.push([r.raw.benchmark_ticker, 'var(--color-warning)']);
  if (visible('Капитал')) legend.push(['Начальный капитал', 'var(--color-baseline)']);
  if (visible('Просадка')) legend.push(['Просадка', 'var(--color-surface-elevated)']);
  return (
    <Card as="section" heading="Equity curve" meta={capitalSummary(r).equity}>
      <div className={s.controls}>
        <SegmentedControl
          label="Период"
          options={total <= 365 ? ['Весь период', '3 мес'] : ['Весь период', 'Год', '3 мес']}
          active={[period]}
          select={select}
        />
        <SegmentedControl label="Ось" options={['₽', '%']} active={[axis]} select={setAxis} />
        <SegmentedControl
          label="Вид"
          options={['Ступени', 'Линия']}
          active={[mode]}
          select={setMode}
        />
        <SegmentedControl
          label="Показать"
          options={layers}
          active={layers.filter(visible)}
          select={toggle}
        />
      </div>
      <div className={s.zoom} role="group" aria-label="Масштаб">
        Масштаб
        <button type="button" aria-label="Отдалить" disabled={!limit} onClick={() => zoom(1.5)}>
          <PixelIcon name="zoomOut" />
        </button>
        <button
          type="button"
          aria-label="Приблизить"
          disabled={span <= MIN_DAYS}
          onClick={() => zoom(1 / 1.5)}
        >
          <PixelIcon name="zoomIn" />
        </button>
        <button type="button" disabled={!limit} onClick={() => select('Весь период')}>
          Сбросить
        </button>
      </div>
      <div className={s.navigation}>
        <button
          type="button"
          aria-label="Предыдущий период"
          disabled={position === 0}
          onClick={() => move(position - span)}
        >
          <PixelIcon name="previous" />
        </button>
        <span aria-live="polite">{range}</span>
        <button
          type="button"
          aria-label="Следующий период"
          disabled={position === limit}
          onClick={() => move(position + span)}
        >
          <PixelIcon name="next" />
        </button>
        <div className={s.timeline}>
          {limit > 0 && (
            <input
              style={
                { '--window-width': (100 * span) / (limit + span) + 'cqw' } as React.CSSProperties
              }
              type="range"
              aria-label="Положение графика"
              aria-valuetext={range}
              min={0}
              max={limit}
              value={position}
              onChange={(event) => move(event.target.valueAsNumber)}
            />
          )}
        </div>
      </div>
      <div className={s.plot}>
        <div className={s.y}>
          {labelsY.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
        <div
          className={s.canvas}
          onPointerEnter={() => setDismissed(selection)}
          onPointerLeave={() => setDismissed(selection)}
        >
          <svg
            ref={svgRef}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'touch') {
                setCursor(null);
                setDismissed(selection);
              }
            }}
            onPointerCancel={() => setCursor(null)}
            onDoubleClick={() => select('Весь период')}
            role="img"
            aria-label={'График стоимости портфеля, ' + period + ', ' + axis}
            viewBox={viewBox}
            className={limit ? s.draggable : undefined}
            onPointerDown={(event) => {
              setCursor(pointerFraction(event.currentTarget, event.clientX));
              if (!limit || event.button !== 0 || !event.isPrimary) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: event.pointerId, x: event.clientX, day: position };
            }}
            onPointerMove={(event) => {
              setCursor(pointerFraction(event.currentTarget, event.clientX));
              const origin = drag.current;
              if (!origin || origin.id !== event.pointerId) return;
              move(
                origin.day +
                  ((origin.x - event.clientX) * span) /
                    event.currentTarget.getBoundingClientRect().width,
              );
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            preserveAspectRatio="none"
          >
            {visible('Просадка') && drawdown && (
              <path d={drawdown} fill="var(--color-surface-elevated)" />
            )}
            {benchmark && (
              <path
                d={benchmarkPath}
                fill="none"
                stroke="var(--color-warning)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {points.length === 1 && (
              <circle cx="0" cy={scale(Number(points[0]?.equity))} r="5" fill="var(--color-text)" />
            )}
            <g className={s.timeGrid} stroke="var(--color-border)" aria-hidden="true">
              {ticks.map(({ x }, index) => (
                <line key={index} x1={x} x2={x} y2="300" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
            <path d="M0 100H1000 M0 200H1000" stroke="var(--color-border-subtle)" />
            {visible('Капитал') && (
              <line
                x2="1000"
                y1={scale(r.initialCapital)}
                y2={scale(r.initialCapital)}
                stroke="var(--color-baseline)"
                strokeDasharray="6 6"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path d={path + ' V300 H0 Z'} fill="var(--color-text)" opacity=".06" />
            <path
              d={path}
              fill="none"
              stroke="var(--color-text)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {visible('Сделки') && (
            <TradeMarkers
              trades={trades}
              result={r}
              scale={scale}
              first={first}
              span={span}
              active={hover ?? (cursor === null ? selectedTrade : null)}
              onSelect={onSelect}
            />
          )}
          {cursor !== null && sample && (
            <>
              <div className={s.crossX} style={{ left: sampleX + '%' }} />
              <div className={s.crossY} style={{ top: scale(Number(sample.equity)) / 3 + '%' }} />
              <div
                className={s.dot}
                style={{ left: sampleX + '%', top: scale(Number(sample.equity)) / 3 + '%' }}
              />
              <div
                role="tooltip"
                className={cn(s.tooltip, Number(sample.equity) < r.initialCapital && s.red)}
                style={{
                  [cursor > 0.5 ? 'left' : 'right']: 'var(--space-1-5)',
                  [scale(Number(sample.equity)) > 150 ? 'top' : 'bottom']: 'var(--space-1-5)',
                }}
              >
                {dateFormat.format(Date.parse(sample.timestamp))}
                <br />
                {groupDigits(sample.equity.replace('.', ','))} ₽
                <br />
                {benchmark && (
                  <>
                    {r.raw.benchmark_ticker}{' '}
                    {groupDigits(sample.benchmark_equity.replace('.', ','))} ₽<br />
                  </>
                )}
                {visible('Просадка') && (
                  <>
                    Просадка {sample.drawdown_pct.replace('.', ',')} %<br />
                  </>
                )}
                {groupDigits(
                  (Number(sample.equity) / r.initialCapital - 1).toLocaleString('ru-RU', {
                    style: 'percent',
                    maximumFractionDigits: 2,
                    signDisplay: 'exceptZero',
                  }),
                )}
              </div>
            </>
          )}
        </div>
        <div className={s.x}>
          {ticks.map(({ label, fraction }, index) => (
            <span key={index} style={{ left: fraction * 100 + '%' }}>
              {label}
            </span>
          ))}
        </div>
      </div>
      <ChartLegend items={legend} />
    </Card>
  );
}
import { groupDigits } from '@/utils/groupDigits';
