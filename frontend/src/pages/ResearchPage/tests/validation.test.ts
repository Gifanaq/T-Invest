import { createDefaultResearchValues } from '@/config/research';

import { mockDataVersions } from '../../../../tests/mocks';
import { buildPassportFields } from '../utils/buildPassportFields';
import { validateResearchForm } from '../utils/validation';

describe('research validation', () => {
  it('accepts default values', () => {
    const values = createDefaultResearchValues('moex-v12');
    expect(validateResearchForm(values, mockDataVersions)).toEqual({});
  });

  it('rejects short MA >= long MA', () => {
    const values = {
      ...createDefaultResearchValues('moex-v12'),
      shortMa: '50',
      longMa: '20',
    };
    expect(validateResearchForm(values, mockDataVersions).shortMa).toBe(
      'Должна быть меньше длинной',
    );
  });

  it('blocks dates outside 2020–2024', () => {
    const values = {
      ...createDefaultResearchValues('moex-v12'),
      dateFrom: '2019-12-31',
    };
    expect(validateResearchForm(values, mockDataVersions).dateFrom).toBe(
      'Период исследования: 2020–2024',
    );
  });

  it('checks period coverage against selected data version', () => {
    const values = {
      ...createDefaultResearchValues('moex-v10'),
      dateFrom: '2021-01-04',
      dateTo: '2023-12-29',
    };
    expect(validateResearchForm(values, mockDataVersions).dateFrom).toMatch(/2022-01-03/);
  });

  it('validates stress scenario fields only when enabled', () => {
    const invalidStress = {
      ...createDefaultResearchValues('moex-v12'),
      stressEnabled: true,
      stressVolatilityMultiplier: '0,5',
      stressStartDate: '2020-05-01',
      stressEndDate: '2020-04-30',
    };
    const errors = validateResearchForm(invalidStress, mockDataVersions);
    expect(errors.stressVolatilityMultiplier).toBe('От 1,1 до 10');
    expect(errors.stressStartDate).toBe('Вне выбранного периода');
    expect(errors.stressEndDate).toBe('Окончание раньше начала');

    const disabledStress = { ...invalidStress, stressEnabled: false };
    expect(validateResearchForm(disabledStress, mockDataVersions)).toEqual({});
  });

  it('rejects unsafe extreme values across capital, costs, delay, liquidity, stress and seed', () => {
    const values = {
      ...createDefaultResearchValues('moex-v12'),
      instruments: Array.from(
        { length: 21 },
        (_, i) => `T${String.fromCharCode(65 + (i % 26))}`,
      ).join(','),
      initialCapital: '500',
      commissionPercent: '8',
      slippagePercent: '6',
      executionDelayBars: '-1',
      liquidityLimitPercent: '0,01',
      stressVolatilityMultiplier: '25',
      seed: '2147483648',
    };
    const errors = validateResearchForm(values, mockDataVersions);
    expect(errors.instruments).toBe('Не более 20 тикеров');
    expect(errors.initialCapital).toBe('От 1 000 до 1 000 000 000 ₽');
    expect(errors.commissionPercent).toBe('От 0 до 5%');
    expect(errors.slippagePercent).toBe('От 0 до 5%');
    expect(errors.executionDelayBars).toBe('Целое число от 0');
    expect(errors.liquidityLimitPercent).toBe('От 0,1 до 100%');
    expect(errors.stressVolatilityMultiplier).toBe('От 1,1 до 10');
    expect(errors.seed).toBe('Целое от 0 до 2 147 483 647');
  });

  it('checks allocation only for buy and hold', () => {
    const values = { ...createDefaultResearchValues('moex-v12'), allocationPercent: '0' };
    expect(validateResearchForm(values, mockDataVersions)).toEqual({});
    expect(
      validateResearchForm({ ...values, strategy: 'buy_and_hold' }, mockDataVersions)
        .allocationPercent,
    ).toBe('Больше 0 и не больше 100%');
  });

  it('rejects duplicate tickers and stress ending outside the period', () => {
    const values = {
      ...createDefaultResearchValues('moex-v12'),
      instruments: 'SBER, sber',
      stressEndDate: '2023-12-30',
    };
    expect(validateResearchForm(values, mockDataVersions)).toMatchObject({
      instruments: 'Тикеры не должны повторяться',
      stressEndDate: 'Вне выбранного периода',
    });
  });

  it('checks MA and mean windows against period length', () => {
    const shortPeriod = {
      ...createDefaultResearchValues('moex-v12'),
      dateFrom: '2022-02-20',
      dateTo: '2022-03-05',
      stressStartDate: '2022-02-24',
      longMa: '50',
    };
    const errors = validateResearchForm(shortPeriod, mockDataVersions);
    expect(errors.longMa).toMatch(/Не больше длины периода/);

    const shortMean = {
      ...shortPeriod,
      strategy: 'mean_reversion' as const,
      meanWindow: '30',
      deviationThreshold: '15',
    };
    const mrErrors = validateResearchForm(shortMean, mockDataVersions);
    expect(mrErrors.meanWindow).toMatch(/Не больше длины периода/);
    expect(mrErrors.deviationThreshold).toBe('От 0,1 до 10 σ');
  });

  it('validates both stress dates inside the research period', () => {
    const tailStress = {
      ...createDefaultResearchValues('moex-v12'),
      dateFrom: '2021-01-04',
      dateTo: '2023-12-29',
      stressStartDate: '2023-12-29',
      stressEndDate: '2024-01-01',
    };
    expect(validateResearchForm(tailStress, mockDataVersions).stressEndDate).toBe(
      'Вне выбранного периода',
    );
  });

  it('updates passport preview fields dynamically', () => {
    const values = {
      ...createDefaultResearchValues('moex-v11'),
      strategy: 'mean_reversion' as const,
      meanWindow: '14',
      deviationThreshold: '1,5',
      stressEnabled: false,
    };
    const fields = buildPassportFields(values);
    expect(fields.find((f) => f.label === 'Период')?.value).toBe('04.01.2021 — 29.12.2023');
    expect(fields.find((f) => f.label === 'Стратегия')?.value).toBe('Mean Reversion (14д, 1,5σ)');
    expect(fields.find((f) => f.label === 'Данные')?.value).toBe('moex-v11');
    expect(fields.find((f) => f.label === 'Стресс')).toBeUndefined();
    expect(fields.some((f) => f.label === 'Версия кода')).toBe(false);
  });

  it('rejects IMOEX as an explicit instrument', () => {
    const values = { ...createDefaultResearchValues('moex-v12'), instruments: 'SBER, IMOEX' };
    expect(validateResearchForm(values, mockDataVersions).instruments).toBe(
      'IMOEX нельзя добавить как отдельный инструмент',
    );
  });
});
