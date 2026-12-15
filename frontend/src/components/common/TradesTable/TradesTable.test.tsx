import { render, screen, within } from '@testing-library/react';
import { TradesTable } from './TradesTable';
import s from './TradesTable.module.css';
import { emptyFilters } from '@/hooks';
import { results } from '@/mocks';
const result = results.find((item) => item.id === 'R-0041');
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
