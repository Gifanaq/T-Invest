import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignalsChart } from './SignalsChart';
import { makeRunDetail } from '../../../../tests/apiFixtures';
import { toResult } from '@/utils/toResult';

const result = toResult(
  makeRunDetail({
    tickers: ['SBER', 'GAZP'],
    report_data: {
      equity_curve: [],
      indicators: {
        SBER: [
          { timestamp: '2021-01-04T20:59:59+00:00', close: '272', sma_fast: null },
          { timestamp: '2021-01-05T20:59:59+00:00', close: '274', sma_fast: '273' },
        ],
        GAZP: [{ timestamp: '2021-01-04T20:59:59+00:00', close: '220', z_score: '0.5' }],
      },
      trades: [
        {
          timestamp: '2021-01-04T20:59:59Z',
          ticker: 'SBER',
          side: 'buy',
          requested_qty: '1',
          executed_qty: '1',
          target_price: '272',
          execution_price: '272',
          commission: '0',
          slippage_cost: '0',
          total_cost: '0',
          cash_after: '1',
          position_after: '1',
          avg_entry_price_after: '272',
        },
      ],
    },
  }),
);
if (!result) throw new Error('Missing fixture');

describe('SignalsChart', () => {
  it('switches ticker and plots its backend indicator series', () => {
    render(<SignalsChart result={result} selection={null} onHover={vi.fn()} onSelect={vi.fn()} />);
    expect(screen.getByRole('img', { name: 'Сигналы SBER' })).toBeTruthy();
    expect(screen.getByText('sma_fast')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'GAZP' }));
    expect(screen.getByRole('img', { name: 'Сигналы GAZP' })).toBeTruthy();
    expect(screen.getByText(/Z-score/)).toBeTruthy();
  });

  it('links same-time trade using parsed ISO timestamps', () => {
    const onHover = vi.fn();
    const onSelect = vi.fn();
    render(<SignalsChart result={result} selection={null} onHover={onHover} onSelect={onSelect} />);
    const marker = screen.getByRole('button', { name: /Покупка SBER/ });
    fireEvent.pointerEnter(marker);
    expect(onHover).toHaveBeenCalledWith(result.trades[0]);
    fireEvent.click(marker);
    expect(onSelect).toHaveBeenCalledWith(result.trades[0]);
  });
});
