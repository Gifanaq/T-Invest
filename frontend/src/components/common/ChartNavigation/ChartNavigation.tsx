import type { CSSProperties, ReactNode } from 'react';
import type { useChartWindow } from '@/hooks';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { PixelIcon } from '@/components/ui/PixelIcon';
import s from './ChartNavigation.module.css';

export function ChartNavigation({
  window,
  children,
}: {
  window: ReturnType<typeof useChartWindow>;
  children?: ReactNode;
}) {
  const { period, select, position, limit, span, move, range, zoom, total } = window;
  return (
    <>
      <div className={s.controls}>
        <SegmentedControl
          label="Период"
          options={total <= 365 ? ['Весь период', '3 мес'] : ['Весь период', 'Год', '3 мес']}
          active={[period]}
          select={select}
        />
        {children}
      </div>
      <div className={s.zoom} role="group" aria-label="Масштаб">
        Масштаб
        <button type="button" aria-label="Отдалить" disabled={!limit} onClick={() => zoom(1.5)}>
          <PixelIcon name="zoomOut" />
        </button>
        <button
          type="button"
          aria-label="Приблизить"
          disabled={span <= window.minSpan}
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
              style={{ '--window-width': (100 * span) / (limit + span) + 'cqw' } as CSSProperties}
              type="range"
              aria-label="Положение графика"
              aria-valuetext={range}
              min={0}
              max={limit}
              step={window.step}
              value={position}
              onChange={(event) => move(event.target.valueAsNumber)}
            />
          )}
        </div>
      </div>
    </>
  );
}
