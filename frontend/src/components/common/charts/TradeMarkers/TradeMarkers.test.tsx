import { fireEvent, render, screen, within } from '@testing-library/react';

import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import { TradeMarkers } from './TradeMarkers';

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

it('anchors signals at the close and preserves the execution price on hover', () => {
  const firstTrade = result.trades[0];
  if (!firstTrade) throw new Error('Missing fixture trade');
  const trade = { ...firstTrade, price: '123,45' };
  const rejected = { ...trade, ticker: 'GAZP', status: 'Отклонена' };
  const invalid = { ...trade, ticker: 'LKOH', price: '—' };
  const scale = vi.fn(() => 80);
  const onHover = vi.fn();
  render(
    <TradeMarkers
      result={result}
      trades={[trade, rejected, invalid]}
      first={Date.parse('2021-01-04')}
      span={1089}
      scale={scale}
      active={null}
      closeAt={() => 120}
      onHover={onHover}
      onSelect={vi.fn()}
    />,
  );
  const marker = screen.getByRole('button', {
    name: `${trade.side} ${trade.ticker} ${trade.time} МСК`,
  });
  expect(scale).toHaveBeenCalledWith(120);
  expect(scale).not.toHaveBeenCalledWith(123.45);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  fireEvent.pointerEnter(marker);
  expect(onHover).toHaveBeenLastCalledWith(trade);
  fireEvent.pointerLeave(marker);
  expect(onHover).toHaveBeenLastCalledWith(null);
});

it.each([true, false])(
  'splits nearby trades on zoom and regroups on reset (signals: %s)',
  (signals) => {
    const trade = result.trades[0];
    if (!trade) throw new Error('Missing fixture trade');
    const first = Date.parse(trade.timestamp);
    const later = { ...trade, timestamp: new Date(first + 86400000).toISOString() };
    const trades = [trade, later, { ...later, side: 'Продажа' }];
    const chart = (span: number) => (
      <TradeMarkers
        result={result}
        trades={trades}
        first={first}
        span={span}
        scale={() => 150}
        active={null}
        closeAt={signals ? () => 120 : undefined}
        onSelect={vi.fn()}
      />
    );
    const { rerender } = render(chart(20));
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Выбрать сделку: 2/ })).toBeInTheDocument();
    rerender(chart(7));
    expect(screen.getAllByRole('button')).toHaveLength(3);
    rerender(chart(20));
    expect(screen.getAllByRole('button')).toHaveLength(2);
  },
);

it('opens grouped trades as individual choices and dismisses the chooser', () => {
  const firstTrade = result.trades[0];
  if (!firstTrade) throw new Error('Missing fixture trade');
  const secondTrade = { ...firstTrade, ticker: 'GAZP' };
  const onSelect = vi.fn();
  render(
    <TradeMarkers
      result={result}
      trades={[firstTrade, secondTrade]}
      first={Date.parse('2021-01-04')}
      span={1089}
      scale={() => 150}
      active={null}
      onSelect={onSelect}
    />,
  );
  const marker = screen.getByRole('button', { name: /Выбрать сделку/ });
  fireEvent.click(marker);
  expect(marker).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(marker).toHaveFocus();
  fireEvent.click(marker);
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(marker);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /GAZP/ }));
  expect(onSelect).toHaveBeenCalledWith(secondTrade);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
