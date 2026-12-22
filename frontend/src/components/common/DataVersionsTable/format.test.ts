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
  it('keeps candle counts together without thousands separators', () => {
    expect(formatNumber(6270)).toBe('6270');
    expect(formatNumber(1234567)).toBe('1234567');
  });
});
