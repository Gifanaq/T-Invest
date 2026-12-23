import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { listSecurities } from '@/services/api';
import { useDatasetStore } from '@/stores';

import { makeDataset, makeSecurity } from '../../../../tests/apiFixtures';
import { DataPage } from '../DataPage';

vi.mock('@/services/api', () => ({ listSecurities: vi.fn(), listDatasets: vi.fn() }));

describe('DataPage', () => {
  beforeEach(() => {
    useDatasetStore.getState().reset();
    useDatasetStore.setState({
      status: 'ready',
      selectedId: 'dataset-12',
      datasets: [
        makeDataset({
          securities_count: 2,
          securities: [
            { ...makeSecurity('SBER'), shortname: 'Сбербанк' },
            {
              ...makeSecurity('IMOEX'),
              shortname: 'Индекс МосБиржи',
              instrument_type: 'index',
              is_tradable: false,
            },
          ],
        }),
        makeDataset({
          id: 'dataset-11',
          name: 'moex-v11',
          version: 'moex-v11',
          securities_count: 1,
          securities: [{ ...makeSecurity('GAZP', 'dataset-11'), shortname: 'Газпром' }],
        }),
        makeDataset({ id: 'failed', name: 'failed-version', status: 'failed' }),
      ],
    });
    vi.mocked(listSecurities).mockResolvedValue([makeSecurity()]);
  });

  afterEach(() => useDatasetStore.getState().reset());

  it('makes the chosen version active', async () => {
    render(<DataPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Выбрать версию moex-v11' }));

    expect(screen.getAllByText('активная')).toHaveLength(1);
    const row = screen.getByRole('row', { name: /moex-v11/ });
    expect(within(row).getByText('активная')).toBeInTheDocument();
    expect(useDatasetStore.getState().selectedId).toBe('dataset-11');
    expect(screen.getByRole('button', { name: 'Выбрать версию failed-version' })).toBeDisabled();
  });

  it('opens the actual composition of each version without changing the active dataset', async () => {
    render(<DataPage />);

    const first = screen.getByRole('button', { name: 'Инструменты версии moex-v12: 2' });
    await userEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    const composition = screen.getByRole('region', { name: 'Состав версии moex-v12' });
    expect(within(composition).getByText('IMOEX')).toBeInTheDocument();
    expect(within(composition).getByText('Бенчмарк')).toBeInTheDocument();

    const second = screen.getByRole('button', { name: 'Инструменты версии moex-v11: 1' });
    await userEvent.click(second);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(
      within(screen.getByRole('region', { name: 'Состав версии moex-v11' })).getByText('GAZP'),
    ).toBeInTheDocument();
    expect(useDatasetStore.getState().selectedId).toBe('dataset-12');
    await userEvent.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('region', { name: 'Состав версии moex-v11' }),
    ).not.toBeInTheDocument();
  });
});
