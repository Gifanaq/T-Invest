import { render, screen, within } from '@testing-library/react';

import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import { emptyFilters } from '../hooks/useTradeFilters';
import { TradesTable } from './TradesTable';
import s from './TradesTable.module.css';

const fixture = makeRunDetail();
const trade = fixture.report_data?.trades[0];
if (!trade || !fixture.report_data) throw new Error('Missing fixture');
fixture.report_data.trades.push({ ...trade, requested_qty: '1300' });
const result = toResult(fixture);
if (!result) throw new Error('Missing fixture');

it('distinguishes partial and completed trades', () => {
  render(
    <TradesTable
      result={result}
      newestFirst={result.trades}
      previewSize={6}
      filters={emptyFilters}
      expanded
      selection={null}
      onFilter={vi.fn()}
      setExpanded={vi.fn()}
      onSelect={vi.fn()}
      onHover={vi.fn()}
    />,
  );
  const table = within(screen.getByRole('table'));
  expect(table.getByText('Частично')).toHaveClass(String(s.partial));
  expect(table.getAllByText('Исполнена')[0]).toHaveClass(String(s.filled));
});

it('focuses an offscreen trade selected from the chart', () => {
  const first = result.trades[0];
  if (!first) throw new Error('Missing fixture trade');
  const target = { ...first, ticker: 'GAZP' };
  const rows = [...Array.from({ length: 2999 }, () => ({ ...first })), target];
  render(
    <TradesTable
      result={result}
      newestFirst={rows}
      previewSize={6}
      filters={emptyFilters}
      expanded
      selection={{ target: 'table', trade: target }}
      onFilter={vi.fn()}
      setExpanded={vi.fn()}
      onSelect={vi.fn()}
      onHover={vi.fn()}
    />,
  );
  expect(screen.getByRole('button', { name: /Показать на графике GAZP/ })).toHaveFocus();
});
