import { formatNumber, formatPeriod } from './format';

describe('formatPeriod', () => {
  it('shows a year range', () => {
    expect(formatPeriod('2020-01-03', '2024-12-30')).toBe('2020–2024');
  });

  it('shows a single year once', () => {
    expect(formatPeriod('2022-01-03', '2022-12-30')).toBe('2022');
  });
});

describe('formatNumber', () => {
  it('uses narrow non-breaking separators for candle counts', () => {
    expect(formatNumber(6270)).toBe('6\u202f270');
    expect(formatNumber(1234567)).toBe('1\u202f234\u202f567');
  });
});
