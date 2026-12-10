import { fireEvent, render, screen, within } from '@testing-library/react';

import { RunHistory, type RunHistoryItem } from './RunHistory';

const runs: RunHistoryItem[] = [
  {
    id: 'R-0042',
    strategy: 'MA Crossover',
    period: '2021-01-04 — 2023-12-29',
    dataVersion: 'moex-v12',
    status: 'running',
    returnPercent: null,
    launchedAt: '18.10 14:02',
  },
  {
    id: 'R-0041',
    strategy: 'Buy & Hold',
    period: '2020-01-03 — 2024-12-30',
    dataVersion: 'moex-v12',
    status: 'completed',
    returnPercent: 12.47,
    launchedAt: '18.10 13:40',
  },
];

describe('RunHistory', () => {
  it('renders runs and their statuses', () => {
    render(<RunHistory runs={runs} />);

    expect(screen.getByRole('table', { name: 'История запусков стратегий' })).toBeInTheDocument();
    expect(screen.getByText('R-0042')).toBeInTheDocument();
    expect(screen.getByText('Выполняется')).toBeInTheDocument();
    expect(screen.getByText('+12,47 %')).toBeInTheDocument();
  });

  it('filters runs by strategy', () => {
    render(<RunHistory runs={runs} />);

    fireEvent.change(screen.getByRole('combobox', { name: 'Стратегия' }), {
      target: { value: 'Buy & Hold' },
    });

    const table = screen.getByRole('table', { name: 'История запусков стратегий' });
    expect(within(table).getByText('R-0041')).toBeInTheDocument();
    expect(within(table).queryByText('R-0042')).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no runs', () => {
    render(<RunHistory runs={[]} />);

    expect(screen.getByText('Нет запусков для выбранной стратегии.')).toBeInTheDocument();
  });
});
