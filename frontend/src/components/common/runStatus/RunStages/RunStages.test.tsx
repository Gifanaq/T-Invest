import { render, screen } from '@testing-library/react';

import { RunStages } from './RunStages';

describe('RunStages', () => {
  it('renders stage labels, details, and status icons', () => {
    render(
      <RunStages
        stages={[
          { id: 'validate', label: 'Проверка параметров', status: 'done', detail: 'готово' },
          {
            id: 'simulate',
            label: 'Симуляция торговли',
            status: 'active',
            detail: 'день 412 из 752',
          },
          { id: 'metrics', label: 'Расчёт метрик', status: 'pending' },
        ]}
      />,
    );

    expect(screen.getByText('Стадии')).toBeInTheDocument();
    expect(screen.getByText('Проверка параметров')).toBeInTheDocument();
    expect(screen.getByText('готово')).toBeInTheDocument();
    expect(screen.getByText('день 412 из 752')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Завершено' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Выполняется' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ожидает' })).toBeInTheDocument();
  });
});
