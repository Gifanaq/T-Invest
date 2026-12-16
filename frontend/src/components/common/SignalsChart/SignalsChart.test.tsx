import { render, screen, fireEvent } from '@testing-library/react';
import { SignalsChart } from './SignalsChart';
import { results } from '@/mocks';
it('hides the indicator and markers independently', () => {
  const result = results.find((r) => r.id === 'R-0040');
  if (!result) throw new Error('Missing fixture');
  render(<SignalsChart result={result} />);
  const signals = screen.getByRole('img');
  fireEvent.click(screen.getByRole('button', { name: 'Коридор' }));
  expect(signals.querySelector('polygon')).toBeNull();
  expect(signals.querySelector('rect')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Сигналы' }));
  expect(signals.querySelector('rect')).toBeNull();
});
