import type { Result } from '@/types';

import { capitalSummary } from './capital';

const ruNumber = (value: string) => value.replace('.', ',');

export function buildReportCsv(result: Result): string {
  const { equity, profit } = capitalSummary(result);
  const rows: (string | number)[][] = [
    ['ID', result.id],
    ['Завершён', result.finished],
    ...result.passport.map(({ label, value }) => [label, value]),
    [],
    ...result.metrics.map(({ label, value, hint }) => [label, value, hint]),
    ['Капитал', equity],
    ['Прибыль', profit],
    [],
    ['Сделки', String(result.trades.length)],
    [
      'Время (МСК)',
      'Тикер',
      'Сторона',
      'Запрошено',
      'Исполнено',
      'Цена',
      'Сумма',
      'Комиссия',
      'Проскальзывание',
      'Статус',
    ],
    ...result.trades.map((trade, index) => {
      const raw = result.raw.report_data?.trades[index];
      if (!raw) throw new Error('Нет исходных данных сделки');
      return [
        trade.time,
        trade.ticker,
        trade.side,
        ruNumber(raw.requested_qty),
        ruNumber(raw.executed_qty),
        ruNumber(raw.execution_price),
        ruNumber(trade.amount),
        ruNumber(raw.commission),
        ruNumber(raw.slippage_cost),
        trade.status,
      ];
    }),
  ];
  return (
    '\uFEFF' +
    rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(';'))
      .join('\r\n')
  );
}

export function downloadReport(result: Result) {
  const csv = buildReportCsv(result);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = result.id + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
