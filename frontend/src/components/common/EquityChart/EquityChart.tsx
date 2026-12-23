import { chartScale } from '@/utils/chartScale';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend, type LegendItem } from '@/components/common/ChartLegend';
import { ChartNavigation } from '@/components/common/ChartNavigation';
import { useImperativeHandle, useState, useMemo } from 'react';
import type { Result, Trade, TradeSelection } from '@/types';
import { useChartWindow, useChartLayers } from '@/hooks';
import { cn, sampleCurve, capitalSummary, DAY } from '@/utils';
import { TradeMarkers } from '@/components/common/TradeMarkers';
import { Card } from '@/components/ui/Card';
import s from '../ChartPlot.module.css';
import { displayInterval, sampleSeries } from '@/utils/sampleSeries';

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
  const [dismissed, setDismissed] = useState<TradeSelection | null>(null);
  const chartWindow = useChartWindow(r, undefined, undefined, () => setDismissed(selection));
  const {
    period,
    position,
    span,
    labels,
    viewBox,
    focusTrade,
    svgRef,
    plotRef,
    first,
    visibleEnd,
    total,
    cursor,
    setCursor,
  } = chartWindow;
  const interaction = {
    ...chartWindow.interaction,
    className: chartWindow.limit ? s.draggable : undefined,
  };
  const [axis, setAxis] = useState('₽');
  const { visible, toggle } = useChartLayers();
  const layers = ['Просадка', 'Капитал', 'Сделки', 'Бенчмарк'];
  const selectedTrade =
    selection?.target === 'chart' && selection !== dismissed ? selection.trade : null;
  useImperativeHandle(chartRef, () => (trade: Trade) => {
    setCursor(null);
    if (!visible('Сделки')) toggle('Сделки');
    focusTrade(trade);
  });
  const points = r.equityCurve;
  const benchmark = visible('Бенчмарк');
  const { path, benchmarkPath, scale, labelsY, grid, drawdown, depth, windowPoints, plotted } =
    useMemo(() => {
      const start = Date.parse(points[0]?.timestamp ?? r.raw.period_start);
      // The last step before the left edge continues until the next observation.
      const next = points.findIndex((p) => Date.parse(p.timestamp) > first);
      const from = Math.max(0, (next < 0 ? points.length : next) - 1);
      const after = points.findIndex((p) => Date.parse(p.timestamp) > visibleEnd);
      const windowPoints = points.slice(from, after < 0 ? points.length : after);
      const values = windowPoints.flatMap((p) =>
        benchmark ? [Number(p.equity), Number(p.benchmark_equity)] : [Number(p.equity)],
      );
      if (!values.length || span === total) values.push(r.initialCapital);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const axisValue = (amount: number) =>
        axis === '%' ? ((amount - r.initialCapital) / r.initialCapital) * 100 : amount;
      const y = chartScale(axisValue(min), axisValue(max), axis === '%' ? '%' : '₽');
      const scale = (amount: number) => y.scale(axisValue(amount));
      const x = (timestamp: string) => (1000 * (Date.parse(timestamp) - start)) / (DAY * total);
      const interval = displayInterval(span * DAY, chartWindow.step * DAY);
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
      const drawdown = sampleSeries(windowPoints, interval, time, (p) => Number(p.drawdown_pct), 'peak')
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
    }, [
      points,
      chartWindow.step,
      r.initialCapital,
      r.raw.period_start,
      total,
      axis,
      benchmark,
      first,
      visibleEnd,
      span,
    ]);
  const ticks = labels.map((label, index) => {
    const fraction = index / Math.max(1, labels.length - 1);
    return { label, fraction, x: (1000 * (position + span * fraction)) / total };
  });
  const sample = cursor === null ? null : sampleCurve(windowPoints, first + cursor * span * DAY);
  const sampleX = sample
    ? Math.max(0, Math.min(100, ((Date.parse(sample.timestamp) - first) / (span * DAY)) * 100))
    : 0;
  const legend: LegendItem[] = [['Стоимость портфеля', 'var(--color-text)']];
  if (!points.length)
    return <Card heading="Капитал портфеля">Нет данных о стоимости портфеля.</Card>;
  if (benchmark) legend.push(['Бенчмарк ' + r.raw.benchmark_ticker, 'var(--color-warning)']);
  if (visible('Капитал')) legend.push(['Начальный капитал', 'var(--color-baseline)', 'dashed']);
  if (visible('Просадка')) legend.push(['Просадка от пика', 'var(--color-danger)', 'area']);
  const drawdownY = sample ? (100 * Math.abs(Number(sample.drawdown_pct))) / depth : 0;
  return (
    <Card as="section" heading="Equity curve" meta={capitalSummary(r).equity}>
      <ChartNavigation window={chartWindow}>
        <SegmentedControl label="Ось" options={['₽', '%']} active={[axis]} select={setAxis} />
        <SegmentedControl
          label="Показать"
          options={layers}
          active={layers.filter(visible)}
          select={toggle}
        />
      </ChartNavigation>
      <div className={s.plot} ref={plotRef}>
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
            {...interaction}
            role="img"
            aria-label={'График стоимости портфеля, ' + period + ', ' + axis}
            viewBox={viewBox}
            ref={svgRef}
            preserveAspectRatio="none"
          >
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
            <path d={grid} stroke="var(--color-border-subtle)" />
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
              result={{ ...r, equityCurve: plotted }}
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
                {chartWindow.formatTimestamp(Date.parse(sample.timestamp))}
                {chartWindow.intraday ? ' МСК' : ''}
                <br />
                Капитал {groupDigits(sample.equity.replace('.', ','))} ₽
                <br />
                {benchmark && (
                  <>
                    {r.raw.benchmark_ticker}{' '}
                    {groupDigits(sample.benchmark_equity.replace('.', ','))} ₽<br />
                  </>
                )}
                Доходность с начала{' '}
                {groupDigits(
                  (Number(sample.equity) / r.initialCapital - 1).toLocaleString('ru-RU', {
                    style: 'percent',
                    maximumFractionDigits: 2,
                    signDisplay: 'exceptZero',
                  }),
                ).replace(/\s+%$/, '%')}
                {visible('Просадка') && (
                  <>
                    <br />
                    Просадка от пика {sample.drawdown_pct.replace('.', ',')}%
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {visible('Просадка') && (
          <>
            <div className={s.y}>
              <span>0%</span>
              <span>{-depth}%</span>
            </div>
            <div className={cn(s.canvas, s.drawdown)}>
              <svg
                {...interaction}
                role="img"
                aria-label="Просадка портфеля в процентах"
                viewBox={viewBox}
                preserveAspectRatio="none"
              >
                <g className={s.timeGrid} stroke="var(--color-border)" aria-hidden="true">
                  {ticks.map(({ x }, index) => (
                    <line key={index} x1={x} x2={x} y2="300" vectorEffect="non-scaling-stroke" />
                  ))}
                </g>
                <path d={drawdown + ' V0 H0 Z'} fill="var(--color-danger)" fillOpacity=".24" />
                <path
                  d={drawdown}
                  fill="none"
                  stroke="var(--color-danger)"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {sample && (
                <>
                  <div className={s.crossX} style={{ left: sampleX + '%' }} />
                  <div className={s.crossY} style={{ top: drawdownY + '%' }} />
                  <div className={s.dot} style={{ left: sampleX + '%', top: drawdownY + '%' }} />
                </>
              )}
            </div>
          </>
        )}
        <div className={s.x}>
          {ticks.map(({ label, fraction }, index) => (
            <span key={index} style={{ left: fraction * 100 + '%' }}>
              {label}
            </span>
          ))}
        </div>
      </div>
      <ChartLegend items={legend} trades={visible('Сделки') && trades.length > 0} />
    </Card>
  );
}
import { groupDigits } from '@/utils/groupDigits';
