import { groupDigits, narrowGroups } from './groupDigits';

describe('groupDigits', () => {
  it.each([
    ['4512,0000', '4\u202f512,0000'],
    ['−1 284 560,40 ₽', '−1\u202f284\u202f560,40 ₽'],
    ['+1\u00a0234.50 %', '+1\u202f234.50 %'],
    ['123,', '123,'],
    ['0,0001', '0,0001'],
    ['—', '—'],
  ])('preserves precision and units for %s', (input, expected) => {
    expect(groupDigits(input)).toBe(expected);
    expect(groupDigits(expected)).toBe(expected);
  });

  it('only narrows digit groups in hints', () => {
    expect(narrowGroups('От 1 000 до 1 000 000 ₽')).toBe('От 1\u202f000 до 1\u202f000\u202f000 ₽');
  });
});
