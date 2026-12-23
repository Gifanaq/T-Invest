import { render, screen, fireEvent } from '@testing-library/react';

import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import { TradeFilters } from './TradeFilters';

const fixture = makeRunDetail();
const trade = fixture.report_data?.trades[0];
if (!trade || !fixture.report_data) throw new Error('Missing fixture');
fixture.report_data.trades.push({ ...trade, ticker: 'LKOH' }, { ...trade, ticker: 'LKOH' });
const result = toResult(fixture);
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
