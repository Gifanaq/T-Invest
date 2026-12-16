import { render, screen, fireEvent } from '@testing-library/react';
import { EquityChart } from './EquityChart';
import s from './EquityChart.module.css';
import { results } from '@/mocks';
const result = results.find((item) => item.id === 'R-0041');
if (!result) throw new Error('Missing fixture');

it.each(['Год', '3 мес'])('pans %s within the run dates', (period) => {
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
  expect(screen.getByText(/^03\.01\.2020 —/)).toBeInTheDocument();
  fireEvent.click(button('Весь период'));
  expect(chart).toHaveAttribute('viewBox', '0 0 1000 300');
  expect(screen.queryByRole('slider')).toBeNull();
});

it('inspects portfolio values and zooms around the pointer', () => {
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
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  fireEvent.pointerMove(chart, { clientX: 1000 });
  expect(screen.getByRole('tooltip')).toHaveTextContent('30.12.2024');
  expect(screen.getByRole('tooltip')).toHaveTextContent('1 124 700 ₽');
  fireEvent.pointerMove(chart, { clientX: 500 });
  expect(screen.getByRole('tooltip')).toHaveTextContent('≈');
  fireEvent.wheel(chart, { clientX: 0, deltaY: -100 });
  const view = chart.getAttribute('viewBox')?.split(' ').map(Number);
  expect(view?.[0]).toBe(0);
  expect(view?.[2]).toBeCloseTo(800, 0);
  fireEvent.click(screen.getByRole('button', { name: 'Приблизить' }));
  expect(chart.getAttribute('viewBox')).not.toMatch(/^0 0/);
  fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
  expect(chart).toHaveAttribute('viewBox', '0 0 1000 300');
  fireEvent.pointerLeave(chart);
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('zooms with trackpad pinch events without zooming the page', () => {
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
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  const pinch = (deltaY: number) =>
    fireEvent.wheel(chart, { ctrlKey: true, clientX: 500, deltaY, cancelable: true });
  expect(pinch(2)).toBe(false);
  expect(pinch(-2)).toBe(false);
  expect(chart.getAttribute('viewBox')).not.toBe('0 0 1000 300');
  pinch(3);
  expect(chart).toHaveAttribute('viewBox', '0 0 1000 300');
  fireEvent(chart, new MouseEvent('gesturestart', { clientX: 0 }));
  fireEvent(chart, Object.assign(new Event('gesturechange'), { scale: 2 }));
  const view = chart.getAttribute('viewBox')?.split(' ').map(Number);
  expect(view?.[0]).toBe(0);
  expect(view?.[2]).toBeCloseTo(500, 0);
  fireEvent(chart, new Event('gestureend'));
});

it('colors the tooltip red only below starting capital', () => {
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
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 300);
  fireEvent.pointerMove(chart, { clientX: 472 });
  expect(screen.getByRole('tooltip')).toHaveClass(String(s.red));
  fireEvent.pointerMove(chart, { clientX: 1000 });
  expect(screen.getByRole('tooltip')).not.toHaveClass(String(s.red));
});
