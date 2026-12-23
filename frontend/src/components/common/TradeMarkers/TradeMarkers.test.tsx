import { render, screen } from '@testing-library/react';
import { TradeMarkers } from './TradeMarkers';
import { makeRunDetail } from '../../../../tests/apiFixtures';
import { toResult } from '@/utils/toResult';

const result = toResult(makeRunDetail());
if (!result) throw new Error('Missing fixture');

it('places trades from real timestamps and opens linked details', () => {
  const onSelect = vi.fn();
  render(
    <TradeMarkers
      result={result}
      trades={result.trades}
      first={Date.parse('2021-01-04')}
      span={1089}
      scale={() => 150}
      active={null}
      onSelect={onSelect}
    />,
  );
  const marker = screen.getByRole('button', { name: /SBER Покупка/ });
  expect(marker).toBeInTheDocument();
  marker.click();
  expect(onSelect).toHaveBeenCalledWith(result.trades[0]);
});

it('omits trades outside the visible date window', () => {
  if (!result.trades[0]) throw new Error('Missing trade');
  const trade = { ...result.trades[0], timestamp: '2021-06-01T00:00:00Z' };
  render(
    <TradeMarkers
      result={result}
      trades={[trade]}
      first={Date.parse('2021-01-04')}
      span={7}
      scale={() => 150}
      active={null}
      onSelect={vi.fn()}
    />,
  );
  expect(screen.queryByRole('button')).toBeNull();
});
