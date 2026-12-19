import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { DataVersion } from '@/types';

import { DataVersionsTable } from './DataVersionsTable';

const versions: DataVersion[] = [
  {
    id: 'v12',
    name: 'moex-v12',
    loadedAt: '2026-10-14T09:12:00Z',
    periodFrom: '2020-01-03',
    periodTo: '2024-12-30',
    instrumentsCount: 5,
    candlesCount: 6270,
    isActive: true,
  },
  {
    id: 'v11',
    name: 'moex-v11',
    loadedAt: '2026-10-08T17:40:00Z',
    periodFrom: '2020-01-03',
    periodTo: '2024-12-30',
    instrumentsCount: 4,
    candlesCount: 5016,
    isActive: false,
  },
];

describe('DataVersionsTable', () => {
  it('shows formatted version data and marks the active one', () => {
    render(<DataVersionsTable versions={versions} onSelect={vi.fn()} />);

    expect(screen.getByText('14.10.2026 12:12')).toBeInTheDocument();
    expect(screen.getByText('6 270')).toBeInTheDocument();
    expect(screen.getAllByText('2020–2024')).toHaveLength(2);
    expect(screen.getAllByText('активная')).toHaveLength(1);
  });

  it('calls onSelect with the version id', async () => {
    const onSelect = vi.fn();
    render(<DataVersionsTable versions={versions} onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: 'Выбрать версию moex-v11' }));

    expect(onSelect).toHaveBeenCalledWith('v11');
  });

  it('shows an empty state', () => {
    render(<DataVersionsTable versions={[]} onSelect={vi.fn()} />);
    expect(screen.getByText('Загруженных версий пока нет.')).toBeInTheDocument();
  });
});
