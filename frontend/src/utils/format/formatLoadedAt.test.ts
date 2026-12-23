import { formatLoadedAt, formatLoadedDate } from './formatLoadedAt';

describe('formatLoadedAt', () => {
  it('formats the date in Moscow time', () => {
    expect(formatLoadedAt('2026-10-14T09:12:00Z')).toBe('14.10.2026 12:12');
  });

  it('returns a dash for an invalid date', () => {
    expect(formatLoadedAt('not-a-date')).toBe('—');
  });
});

describe('formatLoadedDate', () => {
  it('formats the calendar day in Moscow time without the clock time', () => {
    expect(formatLoadedDate('2026-10-14T22:30:00Z')).toBe('15.10.2026');
  });

  it('returns a dash for an invalid date', () => {
    expect(formatLoadedDate('not-a-date')).toBe('—');
  });
});
