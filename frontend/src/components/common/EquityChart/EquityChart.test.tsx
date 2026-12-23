import type { EquityPointResponse } from '@/types';
import { render, screen, fireEvent } from '@testing-library/react';
import { EquityChart } from './EquityChart';
import s from './EquityChart.module.css';
import { makeRunDetail } from '../../../../tests/apiFixtures';
import { toResult } from '@/utils/toResult';

const result = toResult(makeRunDetail());
if (!result) throw new Error('Missing fixture');

const renderChart = () =>
  render(
    <EquityChart
      result={result}
      trades={result.trades}
      selection={null}
      chartRef={null}
      hover={null}
      onSelect={vi.fn()}
    />,
  );

it.each(['Год', '3 мес'])('pans %s within the run dates', (period) => {
  renderChart();
  const button = (name: string) => screen.getByRole('button', { name });
  fireEvent.click(button(period));
  const chart = screen.getByRole('img', { name: /портфеля/ });
  const last = chart.getAttribute('viewBox');
  expect(button('Следующий период')).toBeDisabled();
  fireEvent.click(button('Предыдущий период'));
  expect(chart.getAttribute('viewBox')).not.toBe(last);
  fireEvent.click(button('Следующий период'));
  expect(chart.getAttribute('viewBox')).toBe(last);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
  expect(button('Предыдущий период')).toBeDisabled();
});

it('inspects real portfolio values and preserves pointer zoom', () => {
  renderChart();
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  fireEvent.pointerMove(chart, { clientX: 1000 });
  expect(screen.getByRole('tooltip')).toHaveTextContent('1 124 700 ₽');
  fireEvent.wheel(chart, { clientX: 0, deltaY: -100 });
  expect(chart.getAttribute('viewBox')).not.toBe('0 0 1000 300');
  fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
  fireEvent.pointerLeave(chart);
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it.each([0, 1, 2])('handles %i points with constant equity', (count) => {
  const equityCurve: EquityPointResponse[] = result.equityCurve.slice(0, count).map((point) => ({
    ...point,
    equity: '1000000',
    benchmark_equity: '1000000',
    drawdown_pct: '0',
  }));
  const { container } = render(
    <EquityChart
      result={{ ...result, equityCurve }}
      trades={[]}
      selection={null}
      chartRef={null}
      hover={null}
      onSelect={vi.fn()}
    />,
  );
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  if (!count) expect(screen.getByText(/Нет данных о стоимости/)).toBeInTheDocument();
  else expect(screen.getByRole('img', { name: /портфеля/ })).toBeInTheDocument();
});

it('colors values below starting capital red', () => {
  renderChart();
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  fireEvent.pointerMove(chart, { clientX: 0 });
  expect(screen.getByRole('tooltip')).toHaveClass(String(s.red));
});
