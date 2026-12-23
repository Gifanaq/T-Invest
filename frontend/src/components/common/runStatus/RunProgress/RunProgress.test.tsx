import { render, screen } from '@testing-library/react';

import { RunProgress } from './RunProgress';

describe('RunProgress', () => {
  it('renders title, percent, 20-segment progressbar, and simulation date', () => {
    render(
      <RunProgress
        label="Симуляция торговли"
        percent={55}
        simulationTimestamp="19.08.2022, 18:50 МСК"
      />,
    );

    expect(screen.getByText('Симуляция торговли')).toBeInTheDocument();
    expect(screen.getByText('55%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'Симуляция торговли' });
    expect(bar).toHaveAttribute('aria-valuenow', '55');
    expect(screen.getByText('Дата в симуляции: 19.08.2022, 18:50 МСК')).toBeInTheDocument();
  });

  it('renders error alert when provided', () => {
    render(
      <RunProgress
        label="Ошибка симуляции"
        percent={30}
        errorMessage="Обнаружен запрос данных из будущего"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Обнаружен запрос данных из будущего');
  });
});
