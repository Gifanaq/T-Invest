import { describe, expect, it } from 'vitest';

import type { SimulationPassportResponse } from '@/types';

import { fromPassport } from '../utils/fromPassport';
import { toRunRequest } from '../utils/toRunRequest';

const passport: SimulationPassportResponse = {
  dataset_id: 'dataset-1',
  dataset_version: 'v1',
  tickers: ['SBER', 'GAZP'],
  period_start: '2022-01-01',
  period_end: '2022-12-31',
  initial_capital: '100000.25',
  strategy: { name: 'buy_and_hold', allocation_pct: '37.125' },
  execution_costs: {
    commission_pct: '0.075',
    execution_delay_bars: 2,
    slippage_pct: '0.125',
    max_volume_share: '0.0375',
  },
  stress_scenario: {
    type: 'liquidity_drop',
    start_date: '2022-03-01',
    end_date: '2022-03-10',
    multiplier: '0.275',
  },
  seed: 42,
  benchmark_ticker: 'IMOEX',
  code_version: 'test',
};

describe('fromPassport', () => {
  it('restores request values and keeps percentage scaling exact', () => {
    const values = fromPassport(passport);
    expect(values).toMatchObject({
      strategy: 'buy_and_hold',
      allocationPercent: '37,125',
      commissionPercent: '0,075',
      slippagePercent: '0,125',
      liquidityLimitPercent: '3,75',
      stressLiquidityPercent: '27,5',
      instruments: 'SBER, GAZP',
    });
    const request = toRunRequest(values);
    expect(request.execution_costs.max_volume_share).toBeCloseTo(0.0375);
    expect(request.stress_scenario?.multiplier).toBeCloseTo(0.275);
    expect(request.strategy).toEqual({ name: 'buy_and_hold', allocation_pct: 37.125 });
  });

  it('scales fractional percentages without floating point artifacts', () => {
    expect(
      fromPassport({
        ...passport,
        execution_costs: { ...passport.execution_costs, max_volume_share: '0.29' },
        stress_scenario: {
          start_date: '2022-03-01',
          end_date: '2022-03-10',
          type: 'liquidity_drop',
          multiplier: '0.29',
        },
      }).liquidityLimitPercent,
    ).toBe('29');
    expect(
      fromPassport({
        ...passport,
        execution_costs: { ...passport.execution_costs, max_volume_share: '0.29' },
        stress_scenario: {
          start_date: '2022-03-01',
          end_date: '2022-03-10',
          type: 'liquidity_drop',
          multiplier: '0.29',
        },
      }).stressLiquidityPercent,
    ).toBe('29');
  });

  it('uses form defaults for inactive stress fields', () => {
    const values = fromPassport({ ...passport, stress_scenario: null });
    expect(values.stressEnabled).toBe(false);
    expect(values.stressStartDate).toBe('2022-02-24');
    expect(values.stressEndDate).toBe('2022-03-10');
    expect(values.stressVolatilityMultiplier).toBe('3,0');
    expect(values.stressLiquidityPercent).toBe('20');
  });
});
