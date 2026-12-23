import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { listRuns } from '@/services/api';
import { useDatasetStore } from '@/stores';

import { makeDataset, makeRun } from '../../../../tests/apiFixtures';
import { HomePage } from '../HomePage';

vi.mock('@/services/api', () => ({
  listRuns: vi.fn(),
  listDatasets: vi.fn(),
  listSecurities: vi.fn(),
}));

describe('HomePage', () => {
  beforeEach(() => {
    useDatasetStore.getState().reset();
    useDatasetStore.setState({
      status: 'ready',
      datasets: [makeDataset({ name: 'moex-v1' })],
      selectedId: 'dataset-12',
    });
    vi.resetAllMocks();
  });

  it('loads personal history and links completed runs to their UUID', async () => {
    const run = makeRun({ created_at: '2026-10-15T20:08:00Z' });
    vi.mocked(listRuns).mockResolvedValue([run]);
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(await screen.findByTitle(run.dataset_version)).toHaveTextContent('moex-v1');
    expect(screen.getAllByText('moex-v1')).toHaveLength(2);
    expect(screen.getByText('14.10.2026')).toHaveAttribute('title', '14.10.2026 12:12 МСК');
    expect(screen.getByText('15.10.2026')).toHaveAttribute('title', '15.10.2026 23:08 МСК');
    expect(
      screen.getByText((_, element) => element?.textContent === 'период 2020–2024'),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('listitem')
        .map((item) => item.textContent?.replace(/\u00a0/g, ' ').trim()),
    ).toEqual(['Buy & Hold', '· MA Crossover', '· Mean Reversion']);
    const link = await screen.findByRole('link', { name: `Открыть ${run.id}` });
    expect(link).toHaveAttribute('href', `/results/${run.id}`);
    expect(screen.getByText('04.01.2021 — 29.12.2023')).toBeInTheDocument();
    expect(screen.getByText('+12,47%')).toBeInTheDocument();
  });

  it('filters on the server and resets the page offset', async () => {
    vi.mocked(listRuns)
      .mockResolvedValueOnce(
        Array.from({ length: 11 }, (_, index) => makeRun({ id: `run-${index}` })),
      )
      .mockResolvedValueOnce([makeRun()])
      .mockResolvedValueOnce([]);
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Далее' })).toBeEnabled());
    expect(screen.getAllByRole('link', { name: /^Открыть run-/ })).toHaveLength(10);
    await userEvent.click(screen.getByRole('button', { name: 'Далее' }));
    await waitFor(() =>
      expect(listRuns).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 10, limit: 11 })),
    );
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Стратегия' }),
      'MA Crossover',
    );
    await waitFor(() =>
      expect(listRuns).toHaveBeenLastCalledWith(
        expect.objectContaining({
          strategyName: 'ma_crossover',
          offset: 0,
        }),
      ),
    );
    expect(await screen.findByText('Нет запусков для выбранной стратегии.')).toBeInTheDocument();
  });

  it('shows a retryable history error', async () => {
    vi.mocked(listRuns).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([]);
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Offline');
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Запусков пока нет.')).toBeInTheDocument();
  });
});
