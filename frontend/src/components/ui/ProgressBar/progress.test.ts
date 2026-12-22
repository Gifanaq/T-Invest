import { clampPercent, getFilledSegments } from './progress.ts';

describe('clampPercent', () => {
  it('keeps values within 0–100', () => {
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(120)).toBe(100);
    expect(clampPercent(62)).toBe(62);
    expect(clampPercent(Number.NaN)).toBe(0);
  });
});

describe('getFilledSegments', () => {
  it('rounds to the nearest segment', () => {
    expect(getFilledSegments(62, 16)).toBe(10);
    expect(getFilledSegments(55, 20)).toBe(11);
    expect(getFilledSegments(0, 16)).toBe(0);
    expect(getFilledSegments(100, 16)).toBe(16);
  });
});
