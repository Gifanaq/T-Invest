import { useMemo, useState } from 'react';

import type { Trade, TradeFilterValues } from '@/types';

export const emptyFilters: TradeFilterValues = { ticker: '', side: '', status: '' };

export function useTradeFilters(trades: Trade[]) {
  const [filters, setFilters] = useState(emptyFilters);
  const newestFirst = useMemo(
    () =>
      trades
        .filter(
          (trade) =>
            (!filters.ticker || filters.ticker === trade.ticker) &&
            (!filters.side || filters.side === trade.side) &&
            (!filters.status || filters.status === trade.status),
        )
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)),
    [trades, filters],
  );
  return { filters, setFilters, newestFirst };
}
