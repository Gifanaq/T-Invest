import { render, screen, fireEvent } from '@testing-library/react';
import { SegmentedControl } from './SegmentedControl';

it('marks active choices and reports a click', () => {
  const select = vi.fn();
  render(<SegmentedControl label="Ось" options={['₽', '%']} active={['₽']} select={select} />);
  expect(screen.getByRole('button', { name: '₽' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: '%' }));
  expect(select).toHaveBeenCalledWith('%');
});
