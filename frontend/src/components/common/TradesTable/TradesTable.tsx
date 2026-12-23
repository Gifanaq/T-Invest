import { useTradeWindow } from './useTradeWindow';
import { Button } from '@/components/ui/Button';
import { TradeFilters } from '@/components/common/TradeFilters';
import type { Trade, TradeFilterValues, Result, TradeSelection } from '@/types';
import { cn } from '@/utils';
import { groupDigits } from '@/utils/groupDigits';
import { Card } from '@/components/ui/Card';
import s from './TradesTable.module.css';

const statusStyles: Record<string, string | undefined> = {
  Исполнена: s.filled,
  Частично: s.partial,
  Отклонена: s.rejected,
};

export function TradesTable({
  previewSize,
  filters,
  onFilter,
  result: r,
  newestFirst,
  selection,
  onHover,
  onSelect,
  expanded,
  setExpanded,
}: {
  previewSize: number;
  filters: TradeFilterValues;
  onFilter: (filters: TradeFilterValues) => void;
  newestFirst: Trade[];
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  result: Result;
  selection: TradeSelection | null;
  onHover: (trade: Trade | null) => void;
  onSelect: (trade: Trade) => void;
}) {
  const rows = expanded ? newestFirst : newestFirst.slice(0, previewSize);
  const { viewport, selectedRow, start, end, rowHeight, setTop } = useTradeWindow(rows, selection);
  const spacer = (count: number) =>
    count > 0 && (
      <tr aria-hidden="true">
        <td colSpan={r.columns.length} className={s.spacer} style={{ height: count * rowHeight }} />
      </tr>
    );
  return (
    <Card
      as="section"
      className={s.card}
      heading="Сделки"
      meta={
        <span aria-live="polite">
          {groupDigits(rows.length)} из {groupDigits(newestFirst.length)}
        </span>
      }
    >
      <TradeFilters filters={filters} onFilter={onFilter} trades={r.trades} />
      <div
        ref={viewport}
        className={cn(s.scroll, expanded && s.expanded)}
        onScroll={(event) => setTop(event.currentTarget.scrollTop)}
      >
        <table id="trades" aria-label="Сделки" aria-rowcount={rows.length + 1}>
          <thead>
            <tr>
              {r.columns.map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spacer(start)}
            {rows.slice(start, end).map((row, i) => (
              <tr
                key={start + i}
                aria-rowindex={start + i + 2}
                aria-current={selection?.trade === row}
                ref={selection?.trade === row ? selectedRow : null}
                className={cn(s.tradeRow, selection?.trade === row && s.selectedTrade)}
                onMouseEnter={() => onHover(row)}
                onMouseLeave={() => onHover(null)}
                onClick={() => onSelect(row)}
              >
                <td>
                  <button
                    type="button"
                    className={s.tradeDate}
                    aria-label={`Показать на графике ${row.ticker} ${row.time}`}
                  >
                    {row.time}
                  </button>
                </td>
                <td>{row.ticker}</td>
                <td className={row.side === 'Покупка' ? s.green : s.red}>{row.side}</td>
                <td>
                  {row.quantity
                    .split(/\s*\/\s*/)
                    .map(groupDigits)
                    .join('/')}
                </td>
                <td>{groupDigits(row.price)}</td>
                <td>{groupDigits(row.amount)}</td>
                <td>{groupDigits(row.commission)}</td>
                <td>{groupDigits(row.slippage)}</td>
                <td>
                  <span className={statusStyles[row.status]}>{row.status}</span>
                </td>
              </tr>
            ))}
            {spacer(rows.length - end)}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p role="status">Нет сделок с выбранными параметрами.</p>}
      {newestFirst.length > previewSize && (
        <Button
          raised
          className={s.expand}
          variant="primary"
          aria-expanded={expanded}
          aria-controls="trades"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Свернуть' : 'Показать все сделки'}
        </Button>
      )}
    </Card>
  );
}
