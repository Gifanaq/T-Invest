import { render, screen, fireEvent } from '@testing-library/react';
import { Select } from './Select';

it('forwards the selection to the caller', () => {
  const change = vi.fn();
  render(
    <Select aria-label="Стратегия" onChange={(event) => change(event.target.value)}>
      <option>Все</option>
      <option>MA</option>
    </Select>,
  );
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'MA' } });
  expect(change).toHaveBeenCalledWith('MA');
});
