import type { Result } from '@/types';
import { capitalSummary } from './capital';
export function downloadReport(result: Result) {
  const { id, finished, title, instruments, metrics, passport, columns, trades } = result;
  const { equity, profit } = capitalSummary(result);
  const rows = [
    [id, finished, title, instruments],
    ...passport.map(({ label, value }) => [label, value]),
    [],
    ...metrics.map(({ label, value, hint }) => [label, value, hint]),
    ['Прибыль', profit],
    ['Equity', equity],
    [],
    ['Сделки', String(trades.length)],
    ...(result.tradeNote ? [[result.tradeNote]] : []),
    columns,
    ...trades.map((t) => [
      t.time,
      t.ticker,
      t.side,
      t.quantity,
      t.price,
      t.amount,
      t.commission,
      t.slippage,
      t.status,
    ]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(';'))
    .join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = id + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
