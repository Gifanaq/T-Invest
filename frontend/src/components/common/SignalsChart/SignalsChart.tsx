import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChartLegend } from '@/components/common/ChartLegend';
import type { Result } from '@/types';
import { useChartLayers } from '@/hooks';
import { Card } from '@/components/ui/Card';
import s from './SignalsChart.module.css';

export function SignalsChart({ result: r }: { result: Result }) {
  const { visible, toggle } = useChartLayers();
  const indicator = r.band ? 'Коридор' : 'Средние';
  const options = r.lines.length > 1 ? [indicator, 'Сигналы'] : ['Сигналы'];
  const colors = [
    'var(--color-text)',
    'var(--color-primary)',
    r.band ? 'var(--color-surface-elevated)' : 'var(--color-primary-hover)',
  ];
  const legend: [string, string][] = [];
  r.legend.forEach((name, i) => {
    const marker = i >= r.legend.length - 2;
    if (i === 0 || visible(marker ? 'Сигналы' : indicator))
      legend.push([
        name,
        marker
          ? name === 'Покупка'
            ? 'var(--color-success)'
            : 'var(--color-danger)'
          : (colors[i] ?? 'var(--color-text)'),
      ]);
  });
  return (
    <Card as="section" heading="Сигналы стратегии" meta={<span>{r.description}</span>}>
      <SegmentedControl
        label="Показать"
        options={options}
        active={options.filter(visible)}
        select={toggle}
      />
      <svg
        className={s.signals}
        role="img"
        aria-label={'График сигналов стратегии ' + r.title}
        viewBox="0 0 1000 240"
        preserveAspectRatio="none"
      >
        {visible(indicator) && r.band && (
          <polygon points={r.band} fill="var(--color-surface-elevated)" />
        )}
        {r.lines.map(
          (points, i) =>
            (i === 0 || visible(indicator)) && (
              <polyline
                key={i}
                points={points}
                fill="none"
                stroke={colors[i]}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ),
        )}
        {visible('Сигналы') &&
          r.markers.map(({ x, y, buy }) => (
            <rect
              key={x}
              x={x}
              y={y}
              width="12"
              height="12"
              fill={buy ? 'var(--color-success)' : 'var(--color-danger)'}
              stroke="var(--color-black)"
              strokeWidth="2"
            />
          ))}
      </svg>
      <ChartLegend items={legend} />
    </Card>
  );
}
