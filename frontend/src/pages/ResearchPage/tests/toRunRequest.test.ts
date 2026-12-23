import { describe, expect, it } from 'vitest';

import { createDefaultResearchValues } from '@/config/research';

import { toRunRequest } from '../utils/toRunRequest';

describe('toRunRequest', () => {
  it('maps locale decimals, costs, and disabled stress to the API contract', () => {
    const values = {
      ...createDefaultResearchValues('dataset-id'),
      strategy: 'buy_and_hold' as const,
      stressEnabled: false,
      instruments: 'sber, gazp',
      commissionPercent: '0,05',
    };
    expect(toRunRequest(values)).toMatchObject({
      tickers: ['SBER', 'GAZP'],
      strategy: { name: 'buy_and_hold', allocation_pct: 100 },
      execution_costs: {
        commission_pct: 0.05,
        execution_delay_bars: 0,
        max_volume_share: 0.1,
      },
      stress_scenario: null,
    });
  });

  it('maps both window strategies and volatility stress', () => {
    const values = createDefaultResearchValues('dataset-id');
    expect(toRunRequest(values)).toMatchObject({
      dataset_id: 'dataset-id',
      strategy: { name: 'ma_crossover', fast_window: 20, slow_window: 50 },
      stress_scenario: { type: 'volatility_spike', multiplier: 3 },
    });
    expect(toRunRequest({ ...values, strategy: 'mean_reversion' }).strategy).toEqual({
      name: 'mean_reversion',
      window: 20,
      z_score_threshold: 2,
    });
  });

  it('maps enabled liquidity stress dates and residual liquidity fraction', () => {
    const values = {
      ...createDefaultResearchValues('dataset-id'),
      stressEnabled: true,
      stressType: 'liquidity_drop' as const,
    };
    expect(toRunRequest(values).stress_scenario).toEqual({
      type: 'liquidity_drop',
      start_date: values.stressStartDate,
      end_date: values.stressEndDate,
      multiplier: 0.2,
    });
  });
});
