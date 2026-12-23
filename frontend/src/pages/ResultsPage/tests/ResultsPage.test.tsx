import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import { ROUTES } from '@/config/routes';
import { getRunResult } from '@/services/api';
import { useDatasetStore } from '@/stores';

import { makeDataset, makeRunDetail } from '../../../../tests/apiFixtures';
import { ResultsPage } from '../ResultsPage';

vi.mock('@/services/api', () => ({ getRunResult: vi.fn() }));

const mockedGetRunResult = vi.mocked(getRunResult);
function renderPath(path: string) {
  const router = createMemoryRouter(
    [
      { path: ROUTES.results, element: <ResultsPage /> },
      { path: ROUTES.research, element: <div data-testid="research" /> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('ResultsPage', () => {
  beforeEach(() => mockedGetRunResult.mockReset());

  it('shows the dataset name from the run even when another version is active', async () => {
    useDatasetStore.setState({
      datasets: [makeDataset({ name: 'moex-v1' }), makeDataset({ id: 'other', name: 'moex-v2' })],
      selectedId: 'other',
    });
    try {
      mockedGetRunResult.mockResolvedValue(makeRunDetail());
      renderPath('/results/12345678-1234-1234-1234-123456789012');
      expect(await screen.findByText('moex-v1')).toBeInTheDocument();
      expect(screen.queryByText('moex-v2')).not.toBeInTheDocument();
    } finally {
      act(() => useDatasetStore.getState().reset());
    }
  });

  it('loads the requested run UUID and renders its report', async () => {
    mockedGetRunResult.mockResolvedValue(makeRunDetail());
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    expect(await screen.findByRole('heading', { name: 'Buy & Hold' })).toBeInTheDocument();
    expect(mockedGetRunResult).toHaveBeenCalledWith(
      '12345678-1234-1234-1234-123456789012',
      expect.any(AbortSignal),
    );
    expect(screen.getByRole('table', { name: 'Сделки' })).toBeInTheDocument();
  });

  it('distinguishes missing report data from an empty trade list', async () => {
    mockedGetRunResult.mockResolvedValueOnce(makeRunDetail({ report_data: null }));
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    expect(await screen.findByRole('alert')).toHaveTextContent('Сервер не вернул данные отчёта.');
    mockedGetRunResult.mockResolvedValueOnce(
      makeRunDetail({ report_data: { equity_curve: [], indicators: {}, trades: [] } }),
    );
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    expect(await screen.findByRole('heading', { name: 'Buy & Hold' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Нет сделок');
  });

  it('retries a failed request', async () => {
    mockedGetRunResult
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(makeRunDetail());
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить загрузку' }));
    expect(await screen.findByRole('heading', { name: 'Buy & Hold' })).toBeInTheDocument();
    expect(mockedGetRunResult).toHaveBeenCalledTimes(2);
  });

  it('expands and collapses the trades list', async () => {
    const run = makeRunDetail();
    const trade = run.report_data?.trades[0];
    if (!trade || !run.report_data) throw new Error('Missing fixture');
    run.report_data.trades = Array.from({ length: 8 }, (_, i) => ({
      ...trade,
      timestamp: `2021-01-0${i + 1}T20:59:59Z`,
    }));
    mockedGetRunResult.mockResolvedValue(run);
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    await screen.findByRole('table', { name: 'Сделки' });
    fireEvent.click(screen.getByRole('button', { name: 'Показать все сделки' }));
    expect(screen.getByText('8 из 8')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Свернуть' }));
    expect(screen.getByText('6 из 8')).toBeInTheDocument();
  });

  it('virtualizes 3000 expanded trades and scrolls to later rows', async () => {
    const run = makeRunDetail();
    const trade = run.report_data?.trades[0];
    if (!trade || !run.report_data) throw new Error('Missing fixture');
    run.report_data.trades = Array.from({ length: 3000 }, (_, i) => ({
      ...trade,
      timestamp: new Date(Date.UTC(2021, 0, 1 + i)).toISOString(),
    }));
    mockedGetRunResult.mockResolvedValue(run);
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    const table = await screen.findByRole('table', { name: 'Сделки' });
    fireEvent.click(screen.getByRole('button', { name: 'Показать все сделки' }));
    const body = table.querySelector('tbody');
    if (!body) throw new Error('Expected trade table body');
    const firstRow = within(body).getAllByRole('row')[0];
    if (!firstRow) throw new Error('Expected first trade row');
    const firstIndex = firstRow.getAttribute('aria-rowindex');
    expect(body.querySelectorAll('tr').length).toBeLessThan(100);

    const scrollContainer = table.parentElement;
    if (!scrollContainer) throw new Error('Expected table scroll container');
    Object.defineProperty(scrollContainer, 'scrollTop', { configurable: true, value: 4800 });
    fireEvent.scroll(scrollContainer);
    await waitFor(() => {
      const nextFirstRow = within(body).getAllByRole('row')[0];
      expect(nextFirstRow?.getAttribute('aria-rowindex')).not.toBe(firstIndex);
    });
  });

  it('downloads CSV/report and repeats with passport state', async () => {
    mockedGetRunResult.mockResolvedValue(makeRunDetail());
    const router = renderPath('/results/12345678-1234-1234-1234-123456789012');
    await screen.findByRole('heading', { name: 'Buy & Hold' });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Выгрузить отчёт' }));
      expect(click).toHaveBeenCalledOnce();
    } finally {
      click.mockRestore();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Повторить по паспорту' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(ROUTES.research));
    expect(router.state.location.state).toMatchObject({
      passport: makeRunDetail().passport_config,
      originalId: '12345678-1234-1234-1234-123456789012',
    });
  });

  it('shows the comparison only for a verified repeat', async () => {
    const run = makeRunDetail();
    const originalId = '11111111-2222-3333-4444-555555555555';
    mockedGetRunResult.mockResolvedValueOnce(run).mockResolvedValueOnce({ ...run, id: originalId });
    const router = createMemoryRouter([{ path: ROUTES.results, element: <ResultsPage /> }], {
      initialEntries: [{ pathname: '/results/' + run.id, state: { originalId } }],
    });
    render(<RouterProvider router={router} />);
    expect(await screen.findByText(/полностью совпадает/)).toBeInTheDocument();
    expect(mockedGetRunResult).toHaveBeenLastCalledWith(originalId, expect.any(AbortSignal));
  });

  it('shows 404 for an invalid route identifier', () => {
    renderPath('/results/unknown');
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(mockedGetRunResult).not.toHaveBeenCalled();
  });

  it('selects the exact same-timestamp trade and keeps portfolio equity unchanged when switching ticker', async () => {
    const base = makeRunDetail();
    const report = base.report_data;
    if (!report || !report.trades[0]) throw new Error('Expected fixture trades');
    const first = report.trades[0];
    const laterTrades = Array.from({ length: 6 }, (_, index) => ({
      ...first,
      ticker: 'SBER',
      timestamp: `2021-01-${String(index + 5).padStart(2, '0')}T20:59:59Z`,
    }));
    mockedGetRunResult.mockResolvedValue(
      makeRunDetail({
        tickers: ['SBER', 'GAZP'],
        report_data: {
          equity_curve: report.equity_curve,
          indicators: {
            SBER: [{ timestamp: first.timestamp, close: '272' }],
            GAZP: [{ timestamp: first.timestamp, close: '220' }],
          },
          trades: [
            { ...first, ticker: 'SBER', executed_qty: '1' },
            { ...first, ticker: 'SBER', executed_qty: '2' },
            { ...first, ticker: 'GAZP', executed_qty: '3' },
            ...laterTrades,
          ],
        },
      }),
    );
    renderPath('/results/12345678-1234-1234-1234-123456789012');
    await screen.findByRole('heading', { name: 'Buy & Hold' });
    const equity = screen.getByRole('img', { name: /стоимости портфеля/i });
    const equityPath = equity.querySelector('path[stroke="var(--color-text)"]')?.getAttribute('d');
    expect(equityPath).toBeTruthy();
    const [group] = screen.getAllByRole('button', { name: /Выбрать сделку/ });
    if (!group) throw new Error('Expected grouped trades');
    fireEvent.click(group);
    const choices = screen.getByRole('dialog', { name: 'Выберите сделку' });
    fireEvent.click(within(choices).getByRole('button', { name: /SBER · Покупка · 2 шт\./ }));
    const body = screen.getByRole('table', { name: 'Сделки' }).querySelector('tbody');
    if (!body) throw new Error('Expected trade table body');
    const selectedRow = within(body).getByRole('row', { current: true });
    expect(selectedRow).toHaveTextContent(/2\/1\s?224/);
    const tickers = screen.getByRole('group', { name: 'Тикер' });
    fireEvent.click(within(tickers).getByRole('button', { name: 'GAZP' }));
    expect(screen.getByRole('img', { name: 'Сигналы GAZP' })).toBeInTheDocument();
    expect(equity.querySelector('path[stroke="var(--color-text)"]')?.getAttribute('d')).toBe(
      equityPath,
    );
  });
});
