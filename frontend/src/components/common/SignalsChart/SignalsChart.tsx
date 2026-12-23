import { useMemo, useState } from 'react';
import { ChartNavigation } from '@/components/common/ChartNavigation';
import { TradeMarkers } from '@/components/common/TradeMarkers';
import { useChartWindow } from '@/hooks';
import { DAY, cn } from '@/utils';
import { groupDigits } from '@/utils/groupDigits';
import { buildSignals, numeric, prepareSignals } from './buildSignals';
import plot from '../ChartPlot.module.css';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend, type LegendItem } from '@/components/common/ChartLegend';
import type { Result, Trade, TradeSelection } from '@/types';
import { Card } from '@/components/ui/Card';
import s from './SignalsChart.module.css';

type Props = {
  result: Result;
  selection: TradeSelection | null;
  onHover: (trade: Trade | null) => void;
  onSelect: (trade: Trade) => void;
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

  return (
    <SignalPlot
      key={ticker}
      {...{
        result,
        selection,
        onHover,
        onSelect,
        ticker,
        setTicker,
        showTrades,
        setShowTrades,
        showIndicators,
        setShowIndicators,
      }}
    />
  );
}

type PlotProps = Props & {
  ticker: string;
  setTicker: (ticker: string) => void;
  showTrades: boolean;
  setShowTrades: (value: boolean) => void;
  showIndicators: boolean;
  setShowIndicators: (value: boolean) => void;
};

const format = (value: number) =>
  groupDigits(value.toLocaleString('ru-RU', { maximumFractionDigits: 4 }));
function SignalPlot({
  result,
  selection,
  onHover,
  onSelect,
  ticker,
  setTicker,
  showTrades,
  setShowTrades,
  showIndicators,
  setShowIndicators,
}: PlotProps) {
  const source = useMemo(() => prepareSignals(result, ticker), [result, ticker]);
  const { data, start, end } = source;
  const [dismissed, setDismissed] = useState<TradeSelection | null>(null);
  const chart = useChartWindow(result, start, end, () => setDismissed(selection));
  const { first, visibleEnd } = chart;
  const model = useMemo(
    () => buildSignals(source, first, visibleEnd, showIndicators, showTrades),
    [source, first, visibleEnd, showIndicators, showTrades],
  );
  const { visible, lines, scale, zScale, threshold, score } = model;
  const selectedTrade =
    selection?.target === 'chart' && selection !== dismissed ? selection.trade : null;
  const { position, span, total, labels, cursor, viewBox, interaction, plotRef, svgRef } = chart;
  const ticks = labels.map((label, i) => {
    const fraction = i / Math.max(1, labels.length - 1);
    return { label, fraction, x: (1000 * (position + fraction * span)) / total };
  });
  const grid = (
    <g className={plot.timeGrid} stroke="var(--color-border)" aria-hidden="true">
      {ticks.map(({ x }, i) => (
        <line key={i} x1={x} x2={x} y2="300" vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
  const target = first + (cursor ?? 0) * span * DAY;
  const sample =
    cursor === null || !visible.length
      ? null
      : visible.reduce((a, b) => (Math.abs(a.time - target) <= Math.abs(b.time - target) ? a : b));
  const left = sample
    ? Math.max(0, Math.min(100, (100 * (sample.time - first)) / (span * DAY))) + '%'
    : '0%';
  const cross = (value: number | null, y: (v: number) => number) =>
    sample && (
      <>
        <div className={plot.crossX} style={{ left }} />
        {value !== null && (
          <>
            <div className={plot.crossY} style={{ top: y(value) / 3 + '%' }} />
            <div className={plot.dot} style={{ left, top: y(value) / 3 + '%' }} />
          </>
        )}
      </>
    );
  const svgProps = {
    ...interaction,
    viewBox,
    preserveAspectRatio: 'none',
    className: chart.limit ? plot.draggable : undefined,
  };
  const legend: LegendItem[] = lines.map(({ label, color }) => [label, color]);
  if (score) {
    legend.push(['Z-score', 'var(--color-warning)']);
    if (threshold)
      legend.push(['Пороги ±' + format(threshold) + 'σ', 'var(--color-text-muted)', 'dashed']);
  }
  const levels = threshold ? [threshold, 0, -threshold] : [0];
  const tickerControl = (
    <SegmentedControl label="Тикер" options={result.tickers} active={[ticker]} select={setTicker} />
  );
  const layers = model.hasIndicators ? ['Сделки', 'Индикаторы'] : ['Сделки'];
  return (
    <Card as="section" heading="Сигналы стратегии" meta={<span>{result.title}</span>}>
      {!data.length ? (
        <>
          {tickerControl}
          <span>Нет данных для графика</span>
        </>
      ) : (
        <>
          <ChartNavigation window={chart}>
            {tickerControl}
            <SegmentedControl
              label="Показать"
              options={layers}
              active={layers.filter((layer) => (layer === 'Сделки' ? showTrades : showIndicators))}
              select={(layer) => {
                if (layer === 'Сделки') setShowTrades(!showTrades);
                else setShowIndicators(!showIndicators);
              }}
            />
          </ChartNavigation>
          <div ref={plotRef} className={plot.plot}>
            <div className={plot.y}>
              {model.labels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className={plot.canvas}>
              <svg {...svgProps} ref={svgRef} role="img" aria-label={'Сигналы ' + ticker}>
                {grid}
                <path d={model.grid} stroke="var(--color-border-subtle)" />
                {lines.map(({ name, d, color }) => (
                  <path
                    key={name}
                    d={d}
                    stroke={color}
                    fill="none"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {data.length === 1 && (
                  <circle
                    cx="0"
                    cy={scale(Number(data[0]?.row.close))}
                    r="5"
                    fill="var(--color-text)"
                  />
                )}
              </svg>
              {showTrades && (
                <TradeMarkers
                  executionPrice
                  trades={model.trades}
                  result={result}
                  scale={scale}
                  first={first}
                  span={span}
                  active={cursor === null ? selectedTrade : null}
                  onHover={(trade) => {
                    if (trade) setDismissed(selection);
                    onHover(trade);
                  }}
                  onSelect={onSelect}
                />
              )}
              {sample && (
                <>
                  {cross(numeric(sample.row.close), scale)}
                  <div
                    role="tooltip"
                    className={plot.tooltip}
                    style={{ top: 6, [(cursor ?? 0) > 0.5 ? 'left' : 'right']: 6 }}
                  >
                    {chart.formatTimestamp(sample.time)}
                    {chart.intraday ? ' МСК' : ''}
                    {[...lines, ...(score ? [{ name: 'z_score', label: 'Z-score' }] : [])].map(
                      ({ name, label }) => {
                        const v = numeric(sample.row[name]);
                        return v === null ? null : (
                          <div key={name}>
                            {label} {format(v)}
                            {name === 'z_score' ? '' : ' ₽'}
                          </div>
                        );
                      },
                    )}
                  </div>
                </>
              )}
            </div>
            {score && (
              <>
                <div className={s.levels}>
                  {levels.map((v) => (
                    <span key={v} style={{ top: zScale(v) / 3 + '%' }}>
                      {v > 0 ? '+' : ''}
                      {format(v)}
                    </span>
                  ))}
                </div>
                <div className={cn(plot.canvas, s.score)}>
                  <svg {...svgProps} role="img" aria-label={'Z-score ' + ticker}>
                    {grid}
                    {levels.map((v) => (
                      <line
                        key={v}
                        x2="1000"
                        y1={zScale(v)}
                        y2={zScale(v)}
                        stroke="var(--color-text-muted)"
                        strokeDasharray={v ? '5 5' : undefined}
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                    <path
                      d={score}
                      fill="none"
                      stroke="var(--color-warning)"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  {sample && cross(numeric(sample.row.z_score), zScale)}
                </div>
              </>
            )}
            <div className={plot.x}>
              {ticks.map(({ label, fraction }, i) => (
                <span key={i} style={{ left: fraction * 100 + '%' }}>
                  {label}
                </span>
              ))}
            </div>
          </div>
          <ChartLegend items={legend} trades={showTrades && model.trades.length > 0} />
        </>
      )}
    </Card>
  );
}
