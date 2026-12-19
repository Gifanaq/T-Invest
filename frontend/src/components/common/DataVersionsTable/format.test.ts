import { formatLoadedAt, formatNumber, formatPeriod } from './format';

describe('formatLoadedAt', () => {
  it('formats the date in Moscow time', () => {
    expect(formatLoadedAt('2026-10-14T09:12:00Z')).toBe('14.10.2026 12:12');
  });

  it('returns a dash for an invalid date', () => {
    expect(formatLoadedAt('not-a-date')).toBe('—');
  });
});

describe('formatPeriod', () => {
  it('shows a year range', () => {
    expect(formatPeriod('2020-01-03', '2024-12-30')).toBe('2020–2024');
  });

  it('shows a single year once', () => {
    expect(formatPeriod('2022-01-03', '2022-12-30')).toBe('2022');
  });
});

describe('formatNumber', () => {
  it('groups thousands', () => {
    expect(formatNumber(6270)).toMatch(/^6\s270$/);
  });
});
