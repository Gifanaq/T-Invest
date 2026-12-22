import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { listSecurities } from '@/services/api';
import { useDatasetStore } from '@/stores';
import { makeDataset, makeSecurity } from '../../../tests/apiFixtures';

import { DataPage } from './DataPage';

vi.mock('@/services/api', () => ({ listSecurities: vi.fn(), listDatasets: vi.fn() }));

describe('DataPage', () => {
  beforeEach(() => {
    useDatasetStore.getState().reset();
    useDatasetStore.setState({
      status: 'ready',
      selectedId: 'dataset-12',
      datasets: [
        makeDataset(),
        makeDataset({ id: 'dataset-11', name: 'moex-v11', version: 'moex-v11' }),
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
});
