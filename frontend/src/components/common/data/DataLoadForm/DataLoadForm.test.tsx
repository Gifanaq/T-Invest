import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { DataLoadForm } from './DataLoadForm';

describe('DataLoadForm', () => {
  it('submits parsed params when the form is valid', async () => {
    const onSubmit = vi.fn();
    render(<DataLoadForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Инструменты'), 'sber, gazp');
    await userEvent.click(screen.getByRole('button', { name: 'Загрузить версию' }));

    expect(onSubmit).toHaveBeenCalledWith({
      source: 'moex',
      instruments: ['SBER', 'GAZP'],
      dateFrom: '2020-01-03',
      dateTo: '2024-12-30',
    });
  });

  it('shows errors and does not submit an invalid form', async () => {
    const onSubmit = vi.fn();
    render(<DataLoadForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Загрузить версию' }));

    expect(screen.getByText('Укажите хотя бы один тикер')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows a server error and can be disabled', () => {
    render(<DataLoadForm onSubmit={vi.fn()} error="Мосбиржа недоступна" disabled />);

    expect(screen.getByRole('alert')).toHaveTextContent('Мосбиржа недоступна');
    expect(screen.getByRole('button', { name: 'Загрузить версию' })).toBeDisabled();
  });
});
