import { parseTickers } from '@/utils/forms/parse';

import { validateLoadForm } from './validation';
import type { LoadFormValues } from './validation';

const valid: LoadFormValues = {
  source: 'moex',
  instruments: 'SBER, GAZP',
  dateFrom: '2021-01-04',
  dateTo: '2023-12-29',
};

describe('parseTickers', () => {
  it('trims, uppercases, drops empty items and duplicates', () => {
    expect(parseTickers(' sber, GAZP,, sber, ')).toEqual(['SBER', 'GAZP']);
  });
});

describe('validateLoadForm', () => {
  it('accepts valid values', () => {
    expect(validateLoadForm(valid)).toEqual({});
  });

  it('requires at least one ticker', () => {
    expect(validateLoadForm({ ...valid, instruments: ' , ' }).instruments).toBe(
      'Укажите хотя бы один тикер',
    );
  });

  it('rejects malformed tickers', () => {
    expect(validateLoadForm({ ...valid, instruments: 'SBER, SB ER' }).instruments).toBe(
      'Некорректный тикер: SB ER',
    );
  });

  it('requires both dates', () => {
    const errors = validateLoadForm({ ...valid, dateFrom: '', dateTo: '' });
    expect(errors.dateFrom).toBe('Укажите начало периода');
    expect(errors.dateTo).toBe('Укажите конец периода');
  });

  it('rejects dates outside 2020–2024', () => {
    expect(validateLoadForm({ ...valid, dateFrom: '2019-12-31' }).dateFrom).toBe(
      'Период данных: 2020–2024',
    );
    expect(validateLoadForm({ ...valid, dateTo: '2025-01-01' }).dateTo).toBe(
      'Период данных: 2020–2024',
    );
  });

  it('rejects an end earlier than the start', () => {
    expect(
      validateLoadForm({ ...valid, dateFrom: '2023-01-01', dateTo: '2022-01-01' }).dateTo,
    ).toBe('Конец периода раньше начала');
  });
});
