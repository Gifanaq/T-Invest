import { render, screen, fireEvent } from '@testing-library/react';
import { TradeFilters } from './TradeFilters';
import { results } from '@/mocks';
const result = results.find((item) => item.id === 'R-0041');
if (!result) throw new Error('Missing fixture');

it('offers each ticker once and preserves the other filters', () => {
  const onFilter = vi.fn();
  render(
    <TradeFilters
      filters={{ ticker: '', side: 'Покупка', status: '' }}
      trades={result.trades}
      onFilter={onFilter}
    />,
  );
  expect(screen.getAllByRole('option', { name: 'LKOH' })).toHaveLength(1);
  fireEvent.change(screen.getByRole('combobox', { name: 'Тикер' }), { target: { value: 'LKOH' } });
  expect(onFilter).toHaveBeenCalledWith({ ticker: 'LKOH', side: 'Покупка', status: '' });
});
