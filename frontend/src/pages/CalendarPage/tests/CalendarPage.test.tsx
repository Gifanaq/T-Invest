import { fireEvent, render, screen, within } from '@testing-library/react';

import { CalendarPage } from '../CalendarPage';

describe('CalendarPage', () => {
  it('renders all twelve months and the trading sessions', () => {
    render(<CalendarPage />);

    expect(screen.getAllByRole('table')).toHaveLength(12);
    expect(screen.getByText('Торговых дней в 2024: 253')).toBeInTheDocument();
    expect(screen.getByText('Аукцион открытия')).toBeInTheDocument();
    expect(screen.getByText('Вечерняя сессия')).toBeInTheDocument();
  });

  it('changes the selected year', () => {
    render(<CalendarPage />);
    const yearGroup = screen.getByRole('group', { name: 'Год' });
    const yearButton = within(yearGroup).getByRole('button', { name: '2023' });

    fireEvent.click(yearButton);

    expect(yearButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/^Торговых дней в 2023:/)).toBeInTheDocument();
  });
});
