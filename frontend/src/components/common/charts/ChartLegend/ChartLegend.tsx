import { cn } from '@/utils/cn';

import symbol from '../styles/TradeSymbol.module.css';
import s from './ChartLegend.module.css';

export type LegendItem = [label: string, color: string, style?: 'line' | 'dashed' | 'area'];

export function ChartLegend({ items, trades = false }: { items: LegendItem[]; trades?: boolean }) {
  return (
    <div className={s.legend} role="group" aria-label="Легенда графика">
      {items.map(([name, color, style = 'line']) => (
        <span key={name}>
          <i aria-hidden="true" className={s[style]} style={{ color }} />
          {name}
        </span>
      ))}
      {trades && (
        <div className={s.trades}>
          <span>
            <i aria-hidden="true" className={cn(symbol.triangle, s.buy)} />
            Покупка
          </span>
          <span>
            <i aria-hidden="true" className={cn(symbol.triangle, symbol.down, s.sell)} />
            Продажа
          </span>
        </div>
      )}
    </div>
  );
}
