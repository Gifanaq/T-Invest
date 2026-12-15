import { render, screen } from '@testing-library/react';
import { TradeMarkers } from './TradeMarkers';
import { results } from '@/mocks';
const result = results.find((item) => item.id === 'R-0041');
if (!result) throw new Error('Missing fixture');

it('omits trades outside the visible range', () => {
  render(
    <TradeMarkers
      result={result}
      trades={result.trades}
      points={[
        [0, 248],
        [1000, 35],
      ]}
      mode="Линия"
      first={Date.parse('2020-01-03')}
      span={7}
      total={1823}
      active={null}
      onSelect={vi.fn()}
    />,
  );
  expect(screen.getAllByRole('button')).toHaveLength(4);
  expect(screen.queryByRole('button', { name: /Продажа/ })).toBeNull();
});
