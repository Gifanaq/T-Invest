import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend } from '@/components/common/ChartLegend';
import { useRef, useImperativeHandle, useState, useMemo } from 'react';
import type { Result, Trade, TradeSelection } from '@/types';
import { useChartWindow, useChartLayers } from '@/hooks';
import {
  cn,
  capitalSummary,
  DAY,
  MIN_DAYS,
  dateFormat,
  pointerFraction,
  sampleCurve,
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
  const layers = ['Просадка', 'Капитал', 'Сделки'];
  const [cursor, setCursor] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<TradeSelection | null>(null);
  const selectedTrade =
    selection?.target === 'chart' && selection !== dismissed ? selection.trade : null;
  useImperativeHandle(chartRef, () => (trade: Trade) => {
    setCursor(null);
    if (!visible('Сделки')) toggle('Сделки');
    focusTrade(trade);
  });
  const points = useMemo(
    () => r.curve.split(' ').map((pair) => pair.split(',').map(Number) as [number, number]),
    [r.curve],
  );
  const path = useMemo(
    () =>
      points
        .map(([x, y], i) =>
          i === 0 ? `M${x},${y}` : mode === 'Линия' ? `L${x},${y}` : `H${x}V${y}`,
        )
        .join(' '),
    [points, mode],
  );
  const ticks = labels.map((label, index) => {
    const fraction = index / (labels.length - 1);
    return { label, fraction, x: (1000 * (position + span * fraction)) / total };
  });
  const day = position + (cursor ?? 0) * span;
  const sample = cursor === null ? null : sampleCurve(r, points, (1000 * day) / total, mode);
  const legend: [string, string][] = [['Equity', 'var(--color-text)']];
  if (visible('Капитал')) legend.push(['Начальный капитал', 'var(--color-baseline)']);
  if (visible('Просадка')) legend.push(['Макс. просадка', 'var(--color-surface-elevated)']);
  return (
    <Card as="section" heading="Equity curve" meta={capitalSummary(r).equity}>
      <div className={s.controls}>
        <SegmentedControl
          label="Период"
          options={
            new Set(r.period.split(' — ').map((date) => date.slice(0, 4))).size === 1
              ? ['Весь период', '3 мес']
              : ['Весь период', 'Год', '3 мес']
          }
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
          {r.yLabels.map((value) => (
            <span key={value}>
              {axis === '₽'
                ? value
                : Math.round((parseFloat(value.replace(',', '.')) - 1) * 100) + '%'}
            </span>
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
            {visible('Просадка') && (
              <rect
                x={r.drawdown[0]}
                width={r.drawdown[1]}
                height="300"
                fill="var(--color-surface-elevated)"
              />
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
                y1={r.baseline}
                y2={r.baseline}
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
              points={points}
              mode={mode}
              first={first}
              span={span}
              total={total}
              active={hover ?? (cursor === null ? selectedTrade : null)}
              onSelect={onSelect}
            />
          )}
          {cursor !== null && sample && (
            <>
              <div className={s.crossX} style={{ left: cursor * 100 + '%' }} />
              <div className={s.crossY} style={{ top: sample.y / 3 + '%' }} />
              <div
                className={s.dot}
                style={{ left: cursor * 100 + '%', top: sample.y / 3 + '%' }}
              />
              <div
                role="tooltip"
                className={cn(s.tooltip, sample.amount < r.initialCapital && s.red)}
                style={{
                  [cursor > 0.5 ? 'left' : 'right']: 'var(--space-1-5)',
                  [sample.y > 150 ? 'top' : 'bottom']: 'var(--space-1-5)',
                }}
              >
                {dateFormat.format(first + Math.round(cursor * span) * DAY)}
                <br />
                {sample.approx ? '≈ ' : ''}
                {groupDigits(sample.amount.toLocaleString('ru-RU', { maximumFractionDigits: 0 }))} ₽
                <br />
                {sample.approx ? '≈ ' : ''}
                {groupDigits(
                  (sample.amount / r.initialCapital - 1).toLocaleString('ru-RU', {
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
