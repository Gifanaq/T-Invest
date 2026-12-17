import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { DateInput } from './DateInput';

describe('DateInput', () => {
  it('links the label, hint and error to the input', () => {
    render(
      <DateInput
        label="С"
        value=""
        onChange={vi.fn()}
        hint="Формат ММ/ДД/ГГГГ"
        error="Укажите дату"
      />,
    );

    const input = screen.getByLabelText('С');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Укажите дату Формат ММ/ДД/ГГГГ');
  });

  it('formats YYYY-MM-DD value with slashes', () => {
    render(<DateInput label="С" value="2020-01-03" onChange={vi.fn()} />);

    expect(screen.getByText('01/03/2020')).toBeInTheDocument();
  });

  it('calls onChange when date changes', () => {
    const onChange = vi.fn();
    render(<DateInput label="С" value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('С'), { target: { value: '2020-01-03' } });

    expect(onChange).toHaveBeenCalledWith('2020-01-03');
  });

  it('opens native picker on click when enabled', async () => {
    const user = userEvent.setup();
    render(<DateInput label="С" value="" onChange={vi.fn()} />);

    const input = screen.getByLabelText('С') as HTMLInputElement;
    const showPickerMock = vi.fn();
    input.showPicker = showPickerMock;

    await user.click(input);

    expect(showPickerMock).toHaveBeenCalledTimes(1);
  });
});
