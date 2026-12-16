import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, MemoryRouter, Routes, Route } from 'react-router';
import { ROUTES } from '@/config/routes';
import { HomePage } from '@/pages/HomePage';
import * as utils from '@/utils';
import { ResultsPage } from './ResultsPage';

function open(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path={ROUTES.results} element={<ResultsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

it.each([
  ['R-0041', 'Buy & Hold', '6 из 7', 'Прибыль +124 700,00 ₽'],
  ['R-0038', 'MA Crossover 20/50', '6 из 24', 'Прибыль +59 100,00 ₽'],
  ['R-0040', 'Mean Reversion 20 дн. · 2σ', '6 из 16', 'Прибыль +26 400,00 ₽'],
])('opens %s from the dashboard', async (id, title, count, profit) => {
  open();
  fireEvent.click(screen.getByRole('link', { name: 'Открыть ' + id }));
  expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  expect(screen.getByText(profit)).toBeInTheDocument();
  expect(screen.getByText(count)).toBeInTheDocument();
  expect(screen.getByRole('table', { name: 'Сделки' })).toBeInTheDocument();
});

it('changes chart range, units, line style and signal layers', () => {
  open('/results/R-0040');
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  expect(screen.queryByRole('button', { name: 'Год' })).toBeNull();
  click('3 мес');
  click('%');
  click('Линия');
  const chart = screen.getByRole('img', { name: /портфеля, 3 мес, %/ });
  expect(chart.getAttribute('viewBox')).not.toBe('0 0 1000 300');
  expect(chart.querySelector('path:last-child')?.getAttribute('d')).toContain('L');
  click('Коридор');
  click('Сигналы');
  const signals = screen.getByRole('img', { name: /График сигналов/ });
  expect(signals.querySelector('rect,polygon')).toBeNull();
  expect(signals.querySelectorAll('polyline')).toHaveLength(1);
});

it('shows 404 for an unknown result', () => {
  open('/results/unknown');
  expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
});

it.each([
  ['R-0041', 7],
  ['R-0038', 24],
  ['R-0040', 16],
] as const)('expands and collapses trades for %s', (id, total) => {
  open('/results/' + id);
  const table = within(screen.getByRole('table', { name: 'Сделки' }));
  fireEvent.click(screen.getByRole('button', { name: 'Показать все сделки' }));
  expect(table.getAllByRole('row')).toHaveLength(total + 1);
  expect(screen.getByText(total + ' из ' + total)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Свернуть' }));
  expect(table.getAllByRole('row')).toHaveLength(7);
});

it('opens the exact hidden trade when several orders share a timestamp', () => {
  open('/results/R-0041');
  const marker = screen.getByRole('button', { name: /Открыть сделку LKOH Покупка 2020-01-03/ });
  fireEvent.mouseEnter(marker);
  expect(screen.getByRole('tooltip')).toHaveTextContent('40 шт. × 6 389,5000 ₽');
  fireEvent.click(marker);
  expect(screen.getByText('7 из 7')).toBeInTheDocument();
  const date = screen.getByRole('button', { name: /Показать на графике LKOH 2020-01-03/ });
  expect(date).toHaveFocus();
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(date.closest('tr')).toHaveAttribute('aria-current', 'true');
});

it('highlights a marker on row hover and zooms to a trade even when markers were hidden', () => {
  open('/results/R-0040');
  const date = screen.getByRole('button', { name: /Показать на графике SBER 2022-12-23/ });
  const marker = screen.getByRole('button', { name: /Открыть сделку SBER Продажа 2022-12-23/ });
  fireEvent.mouseEnter(date);
  expect(marker).toHaveAttribute('aria-current', 'true');
  fireEvent.mouseLeave(date);
  expect(marker).not.toHaveAttribute('aria-current', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Сделки' }));
  expect(marker).not.toBeInTheDocument();
  fireEvent.click(date);
  expect(screen.getByRole('button', { name: 'Сделки' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '30.11.2022 — 30.12.2022');
  expect(screen.getByRole('tooltip')).toHaveTextContent('2022-12-23');
});

it('does not restore the selected marker when the pointer leaves the chart', () => {
  open('/results/R-0040');
  fireEvent.click(screen.getByRole('button', { name: /Показать на графике SBER 2022-12-23/ }));
  const marker = screen.getByRole('button', { name: /Открыть сделку SBER Продажа 2022-12-23/ });
  expect(marker).toHaveAttribute('aria-current', 'true');
  const chart = screen.getByRole('img', { name: /портфеля/ });
  chart.getBoundingClientRect = () => new DOMRect(0, 0, 600, 300);
  fireEvent.pointerMove(chart, { clientX: 240 });
  fireEvent.pointerLeave(chart);
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(marker).not.toHaveAttribute('aria-current', 'true');
  fireEvent.mouseEnter(marker);
  expect(screen.getByRole('tooltip')).toHaveTextContent('2022-12-23');
  fireEvent.mouseLeave(marker);
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('combines trade filters, updates markers and clears an empty selection', () => {
  open('/results/R-0041');
  const filter = (name: string, value: string) =>
    fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } });
  const markers = () => screen.queryAllByRole('button', { name: /Открыть сделку/ });
  const reset = screen.getByRole('button', { name: 'Сбросить фильтры' });
  expect(reset).toBeDisabled();
  expect(markers()).toHaveLength(7);
  filter('Тикер', 'LKOH');
  expect(markers()).toHaveLength(3);
  filter('Сторона', 'Покупка');
  expect(markers()).toHaveLength(2);
  filter('Статус', 'Частично');
  expect(markers()).toHaveLength(1);
  expect(screen.getByText('1 из 1')).toBeInTheDocument();
  const table = within(screen.getByRole('table', { name: 'Сделки' }));
  expect(table.getByText('Частично')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Показать все сделки' })).toBeNull();
  filter('Сторона', 'Продажа');
  expect(markers()).toHaveLength(0);
  expect(screen.getByRole('status')).toHaveTextContent('Нет сделок');
  fireEvent.click(reset);
  expect(screen.getByText('6 из 7')).toBeInTheDocument();
  expect(table.getAllByText('Исполнена')[0]).toBeInTheDocument();
  expect(markers()).toHaveLength(7);
});

it('downloads the report for the current run', () => {
  const download = vi.spyOn(utils, 'downloadReport').mockImplementation(() => {});
  try {
    open('/results/R-0041');
    fireEvent.click(screen.getByRole('button', { name: 'Выгрузить отчёт' }));
    expect(download).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'R-0041' }));
  } finally {
    download.mockRestore();
  }
});

it('resets filters, expanded trades and chart zoom when the run changes', async () => {
  const router = createMemoryRouter([{ path: ROUTES.results, element: <ResultsPage /> }], {
    initialEntries: ['/results/R-0038'],
  });
  render(<RouterProvider router={router} />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Тикер' }), { target: { value: 'GAZP' } });
  fireEvent.click(screen.getByRole('button', { name: 'Показать все сделки' }));
  fireEvent.click(screen.getByRole('button', { name: '3 мес' }));
  expect(screen.getByRole('slider')).toBeInTheDocument();
  await act(async () => {
    await router.navigate('/results/R-0040');
  });
  expect(screen.getByRole('combobox', { name: 'Тикер' })).toHaveValue('');
  expect(screen.getByText('6 из 16')).toBeInTheDocument();
  expect(screen.queryByRole('slider')).toBeNull();
});
