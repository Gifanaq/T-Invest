import { Select } from '@/components/ui/Select';
import type { Trade, TradeFilterValues } from '@/types';

import { emptyFilters } from '../hooks/useTradeFilters';
import s from './TradeFilters.module.css';

const fields = [
  { key: 'ticker', label: 'Тикер' },
  { key: 'side', label: 'Сторона' },
  { key: 'status', label: 'Статус' },
] as const;
export function TradeFilters({
  trades,
  filters,
  onFilter,
}: {
  trades: Trade[];
  filters: TradeFilterValues;
  onFilter: (value: TradeFilterValues) => void;
}) {
  return (
    <div className={s.filters} role="group" aria-label="Фильтры сделок">
      {fields.map(({ key, label }) => (
        <label key={key}>
          {label}
          <Select
            value={filters[key]}
            onChange={(event) => onFilter({ ...filters, [key]: event.target.value })}
          >
            <option value="">Все</option>
            {[...new Set(trades.map((trade) => trade[key]))].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </label>
      ))}
      <button
        type="button"
        disabled={!Object.values(filters).some(Boolean)}
        onClick={() => onFilter(emptyFilters)}
      >
        Сбросить фильтры
      </button>
    </div>
  );
}
