import { percentFromFraction } from '@/utils/percentFromFraction';
import type { ResearchFormValues, SimulationPassportResponse } from '@/types';
import { createDefaultResearchValues } from './validation';

const text = (value: string | number) => String(value);
const decimal = (value: string) => value.replace('.', ',');

export function fromPassport(passport: SimulationPassportResponse): ResearchFormValues {
  const stress = passport.stress_scenario;
  const strategy = passport.strategy;
  const defaults = createDefaultResearchValues(passport.dataset_id);
  return {
    strategy: strategy.name,
    allocationPercent:
      strategy.name === 'buy_and_hold'
        ? decimal(strategy.allocation_pct)
        : defaults.allocationPercent,
    shortMa: strategy.name === 'ma_crossover' ? text(strategy.fast_window) : defaults.shortMa,
    longMa: strategy.name === 'ma_crossover' ? text(strategy.slow_window) : defaults.longMa,
    meanWindow: strategy.name === 'mean_reversion' ? text(strategy.window) : defaults.meanWindow,
    deviationThreshold:
      strategy.name === 'mean_reversion'
        ? decimal(strategy.z_score_threshold)
        : defaults.deviationThreshold,
    dataVersionId: passport.dataset_id,
    instruments: passport.tickers.join(', '),
    dateFrom: passport.period_start,
    dateTo: passport.period_end,
    initialCapital: decimal(passport.initial_capital),
    commissionPercent: decimal(passport.execution_costs.commission_pct),
    slippagePercent: decimal(passport.execution_costs.slippage_pct),
    executionDelayBars: text(passport.execution_costs.execution_delay_bars),
    liquidityLimitPercent: percentFromFraction(passport.execution_costs.max_volume_share),
    stressEnabled: stress !== null,
    stressType: stress?.type ?? 'volatility_spike',
    stressStartDate: stress?.start_date ?? defaults.stressStartDate,
    stressEndDate: stress?.end_date ?? defaults.stressEndDate,
    stressVolatilityMultiplier:
      stress?.type === 'volatility_spike'
        ? decimal(stress.multiplier)
        : defaults.stressVolatilityMultiplier,
    stressLiquidityPercent:
      stress?.type === 'liquidity_drop'
        ? percentFromFraction(stress.multiplier)
        : defaults.stressLiquidityPercent,
    seed: text(passport.seed),
  };
}
