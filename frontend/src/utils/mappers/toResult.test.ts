import { makeRunDetail } from '../../../tests/apiFixtures';
import { toResult } from './toResult';

it.each([
  ['272.2800', '272,28'],
  ['196.2000', '196,20'],
  ['125.1230', '125,123'],
  ['125.1234', '125,1234'],
  ['272', '272,00'],
])('formats execution price %s without losing precision', (price, expected) => {
  const run = makeRunDetail();
  const trade = run.report_data?.trades[0];
  if (!trade) throw new Error('Missing fixture');
  trade.execution_price = price;
  expect(toResult(run)?.trades[0]?.price).toBe(expected);
});
