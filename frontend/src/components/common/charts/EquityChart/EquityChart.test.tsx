import { render, screen, fireEvent } from '@testing-library/react';

import type { EquityPointResponse } from '@/types';
import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import s from '../styles/ChartPlot.module.css';
import { EquityChart } from './EquityChart';

const result = toResult(makeRunDetail());
if (!result) throw new Error('Missing fixture');

const renderChart = (equityCurve = result.equityCurve) =>
  render(
    <EquityChart
      result={{ ...result, equityCurve }}
      trades={result.trades}
      selection={null}
      chartRef={null}
      hover={null}
      onSelect={vi.fn()}
    />,
  );

it('offers only shorter presets for a January intraday chart', () => {
  const point = result.equityCurve[0];
  if (!point) throw new Error('Missing fixture');
  renderChart(
    ['03T08:30', '03T08:31', '31T08:30'].map((time) => ({
      ...point,
      timestamp: `2024-01-${time}:00Z`,
    })),
  );
  expect(screen.queryByRole('button', { name: '3 мес' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Год' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Неделя' }));
  expect(screen.getByText(/24\.01\.2024.*31\.01\.2024/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'День' }));
  expect(screen.getByText(/30\.01\.2024.*31\.01\.2024/)).toBeInTheDocument();
});

it('zooms hourly candles to one bar and shows Moscow time', () => {
  const point = result.equityCurve[0];
  if (!point) throw new Error('Missing fixture');
  renderChart(
    ['07', '08', '09'].map((hour) => ({
      ...point,
      timestamp: `2023-12-27T${hour}:59:59Z`,
    })),
  );
  const zoom = screen.getByRole('button', { name: 'Приблизить' });
  expect(zoom).toBeEnabled();
  fireEvent.click(zoom);
  expect(zoom).toBeDisabled();
  expect(screen.getByText(/11:59.*МСК/)).toBeInTheDocument();
});

it('rescales the visible steps without pinning the axis to the initial capital', () => {
  const point = result.equityCurve[0];
  if (!point) throw new Error('Missing fixture');
  const { container } = renderChart([
    { ...point, timestamp: '2021-01-01T00:00:00Z', equity: '1000000' },
    { ...point, timestamp: '2021-06-01T00:00:00Z', equity: '500000' },
    { ...point, timestamp: '2021-12-01T00:00:00Z', equity: '501000' },
    { ...point, timestamp: '2021-12-31T00:00:00Z', equity: '502000' },
  ]);
  const axis = () => container.querySelector(`.${s.y}`);
  fireEvent.click(screen.getByRole('button', { name: '3 мес' }));
  expect(axis()).toHaveTextContent('500 000 ₽');
  expect(axis()).not.toHaveTextContent('1 000 000 ₽');
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
  expect(axis()).toHaveTextContent('1 000 000 ₽');
});

it('switches the equity axis between rubles and percentages', () => {
  const { container } = renderChart();
  const labels = () => container.querySelectorAll(`.${s.y}:first-child span`);
  expect(labels().length).toBeGreaterThanOrEqual(3);
  labels().forEach((label) => expect(label).toHaveTextContent(/^[\d\s-]+ ₽$/));
  fireEvent.click(screen.getByRole('button', { name: '%' }));
  labels().forEach((label) => expect(label).toHaveTextContent(/^-?\d+%$/));
});

it('starts with the benchmark hidden and allows enabling it', () => {
  renderChart();
  const toggle = screen.getByRole('button', { name: 'Бенчмарк' });
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

it.each([
  ['0', '-10%'],
  ['-30', '-40%'],
  ['-35.83', '-50%'],
  ['-90', '-100%'],
  ['-97', '-100%'],
])('pads the drawdown scale for %s without exceeding 100%', (value, label) => {
  renderChart(result.equityCurve.map((point) => ({ ...point, drawdown_pct: value })));
  expect(screen.getByText(label)).toBeInTheDocument();
});

it.each(['Год', '3 мес'])('pans %s within the run dates', (period) => {
  renderChart();
  const button = (name: string) => screen.getByRole('button', { name });
  fireEvent.click(button(period));
  const chart = screen.getByRole('img', { name: /стоимости портфеля/ });
  const last = chart.getAttribute('viewBox');
  expect(button('Следующий период')).toBeDisabled();
  fireEvent.click(button('Предыдущий период'));
  expect(chart.getAttribute('viewBox')).not.toBe(last);
  fireEvent.click(button('Следующий период'));
  expect(chart.getAttribute('viewBox')).toBe(last);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
  expect(button('Предыдущий период')).toBeDisabled();
});

it('syncs the drawdown cursor and zoom with equity and lets users hide the panel', () => {
  renderChart();
  const equity = screen.getByRole('img', { name: /стоимости портфеля/ });
  const depth = screen.getByRole('img', { name: /Просадка портфеля/ });
  equity.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  depth.getBoundingClientRect = () => new DOMRect(0, 310, 1000, 90);
  fireEvent.pointerMove(depth, { clientX: 1000 });
  expect(screen.getByRole('tooltip')).toHaveTextContent('Доходность с начала');
  expect(screen.getByRole('tooltip')).toHaveTextContent('Просадка от пика');
  expect(screen.getByRole('tooltip')).not.toHaveTextContent(/\s%/);
  fireEvent.wheel(depth, { clientX: 500, deltaY: -100 });
  expect(depth.getAttribute('viewBox')).not.toBe('0 0 1000 300');
  expect(depth.getAttribute('viewBox')).toBe(equity.getAttribute('viewBox'));
  fireEvent.click(screen.getByRole('button', { name: 'Просадка' }));
  expect(depth).not.toBeInTheDocument();
  expect(equity).toBeInTheDocument();
});

it('inspects real portfolio values and preserves pointer zoom', () => {
  renderChart();
  const chart = screen.getByRole('img', { name: /стоимости портфеля/ });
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
  else expect(screen.getByRole('img', { name: /стоимости портфеля/ })).toBeInTheDocument();
});

it('colors values below starting capital red', () => {
  renderChart();
  const chart = screen.getByRole('img', { name: /стоимости портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  fireEvent.pointerMove(chart, { clientX: 0 });
  expect(screen.getByRole('tooltip')).toHaveClass(String(s.red));
});
