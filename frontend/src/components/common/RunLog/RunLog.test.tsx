import { render, screen } from '@testing-library/react';

import { RunLog } from './RunLog';

describe('RunLog', () => {
  it('renders timestamped entries', () => {
    render(
      <RunLog
        entries={[
          { id: '1', timestamp: '14:02:01', message: 'Параметры проверены', level: 'info' },
          { id: '2', timestamp: '14:02:05', message: 'Остаток заявки отменён', level: 'warn' },
        ]}
      />,
    );

    expect(screen.getByRole('log', { name: 'Журнал' })).toBeInTheDocument();
    expect(screen.getByText('14:02:01')).toBeInTheDocument();
    expect(screen.getByText('Параметры проверены')).toBeInTheDocument();
    expect(screen.getByText('Остаток заявки отменён')).toBeInTheDocument();
  });

  it('shows empty state when there are no logs', () => {
    render(<RunLog entries={[]} />);
    expect(screen.getByText('Записей пока нет')).toBeInTheDocument();
  });
});
