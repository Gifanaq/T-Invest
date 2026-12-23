import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import { buildSignals, prepareSignals } from './buildSignals';
import { SignalsChart } from './SignalsChart';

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
  it('places markers on the selected close line between candles', () => {
    const source = prepareSignals(result, 'SBER');
    const { closeAt } = buildSignals(source, source.start, source.end, true);
    const first = Date.parse('2021-01-04T20:59:59Z');
    expect(closeAt(first)).toBe(272);
    expect(closeAt(first + 12 * 60 * 60 * 1000)).toBe(273);
    expect(closeAt(first - 1)).toBeNull();
  });

  it('rescales prices when the period moves away from an extreme price and trade', () => {
    const report = {
      ...result,
      indicators: {
        SBER: [
          { timestamp: '2021-01-04T20:59:59Z', close: '272' },
          { timestamp: '2021-08-01T20:59:59Z', close: '100' },
          { timestamp: '2021-12-01T20:59:59Z', close: '101' },
          { timestamp: '2021-12-31T20:59:59Z', close: '102' },
        ],
      },
    };
    render(<SignalsChart result={report} selection={null} onHover={vi.fn()} onSelect={vi.fn()} />);
    const axis = () => screen.getAllByText(/ ₽$/).map((el) => el.textContent);
    const full = axis();
    fireEvent.click(screen.getByRole('button', { name: '3 мес' }));
    expect(axis()).not.toEqual(full);
    expect(axis()).toContain('102 ₽');
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(axis()).toEqual(full);
  });

  it('uses the passport threshold and shares zoom and cursor between price and Z-score', () => {
    const raw = makeRunDetail();
    raw.passport_config.strategy = { name: 'mean_reversion', window: 20, z_score_threshold: '2.5' };
    const report = toResult(raw);
    if (!report) throw new Error('Missing fixture');
    report.indicators = {
      SBER: [
        { timestamp: '2021-01-04T20:59:59Z', close: '272', mean: '270', z_score: '-3' },
        { timestamp: '2021-04-04T20:59:59Z', close: '280', mean: '275', z_score: '1' },
      ],
    };
    render(<SignalsChart result={report} selection={null} onHover={vi.fn()} onSelect={vi.fn()} />);
    const price = screen.getByRole('img', { name: 'Сигналы SBER' });
    const score = screen.getByRole('img', { name: 'Z-score SBER' });
    expect(screen.getByText('Пороги ±2,5σ')).toBeInTheDocument();
    expect(screen.getByText('+2,5')).toBeInTheDocument();
    expect(screen.getByText('-2,5')).toBeInTheDocument();
    price.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
    score.getBoundingClientRect = () => new DOMRect(0, 310, 1000, 110);
    fireEvent.pointerMove(score, { clientX: 0 });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Z-score -3');
    fireEvent.wheel(score, { clientX: 0, deltaY: -100 });
    expect(score.getAttribute('viewBox')).not.toBe('0 0 1000 300');
    expect(price.getAttribute('viewBox')).toBe(score.getAttribute('viewBox'));
    fireEvent.click(screen.getByRole('button', { name: 'Индикаторы' }));
    expect(score).not.toBeInTheDocument();
  });

  it('switches ticker and plots its backend indicator series', () => {
    render(<SignalsChart result={result} selection={null} onHover={vi.fn()} onSelect={vi.fn()} />);
    expect(screen.getByRole('img', { name: 'Сигналы SBER' })).toBeTruthy();
    expect(screen.getByText('Быстрая средняя')).toBeTruthy();
    expect(screen.queryByText(/₽\s*₽/)).not.toBeInTheDocument();
    expect(screen.getByText('Покупка')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Сделки' }));
    expect(screen.queryByText('Покупка')).not.toBeInTheDocument();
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
