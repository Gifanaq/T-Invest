import { render, screen } from '@testing-library/react';

import { MonthCalendar } from './MonthCalendar';

describe('MonthCalendar', () => {
  it('shows the capitalized month name and seven weekday headers', () => {
    render(<MonthCalendar year={2024} month={1} />);
    expect(screen.getByText('Январь')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(7);
  });

  it('renders the right number of days (leap February)', () => {
    render(<MonthCalendar year={2024} month={2} />);
    expect(screen.getByRole('cell', { name: '29' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: '30' })).not.toBeInTheDocument();
  });

  it('starts the week on Monday', () => {
    render(<MonthCalendar year={2024} month={2} />);
    // 1 февраля 2024 — четверг: четвёртая колонка (индекс 3)
    const firstDay = screen.getByRole<HTMLTableCellElement>('cell', { name: '1' });
    expect(firstDay.cellIndex).toBe(3);
  });

  it('marks holidays and weekends for assistive technologies', () => {
    render(<MonthCalendar year={2024} month={1} dayTypes={{ 1: 'holiday' }} />);
    expect(screen.getByRole('cell', { name: /^1.*праздник/ })).toBeInTheDocument();
    // 6 января 2024 — суббота
    expect(screen.getByRole('cell', { name: /^6.*выходной/ })).toBeInTheDocument();
  });
});
