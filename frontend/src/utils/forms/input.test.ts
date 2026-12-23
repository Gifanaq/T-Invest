import { sanitizeDecimalInput, sanitizeIntegerInput, sanitizeTickersInput } from './input';

describe('input sanitizers', () => {
  it('keeps uppercase Latin letters, digits, commas and spaces for tickers', () => {
    expect(sanitizeTickersInput('sber123!@, gazp9 лукойл')).toBe('SBER123, GAZP9 ');
  });

  it('keeps only digits for integers', () => {
    expect(sanitizeIntegerInput('-12e+3,4.5abc')).toBe('12345');
  });

  it('converts dots to commas and keeps only digits and a single comma for decimals', () => {
    expect(sanitizeDecimalInput('0.05')).toBe('0,05');
    expect(sanitizeDecimalInput('1000a.50,25,99')).toBe('1000,502599');
    expect(sanitizeDecimalInput('1000.259', 2)).toBe('1000,25');
  });

  it('keeps digits in ticker symbols', () => {
    expect(sanitizeTickersInput('abc123')).toBe('ABC123');
  });
});
