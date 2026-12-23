import type { BacktestRunRequest, ResearchFormValues } from '@/types';
import { parseLocaleNumber, parseTickers } from '@/utils/forms/parse';

function parseInteger(value: string): number {
  return Number(value.trim());
}

export function toRunRequest(values: ResearchFormValues): BacktestRunRequest {
  const strategy: BacktestRunRequest['strategy'] =
    values.strategy === 'buy_and_hold'
      ? { name: 'buy_and_hold', allocation_pct: parseLocaleNumber(values.allocationPercent) }
      : values.strategy === 'ma_crossover'
        ? {
            name: 'ma_crossover',
            fast_window: parseInteger(values.shortMa),
            slow_window: parseInteger(values.longMa),
          }
        : {
            name: 'mean_reversion',
            window: parseInteger(values.meanWindow),
            z_score_threshold: parseLocaleNumber(values.deviationThreshold),
          };

  const stressScenario = values.stressEnabled
    ? {
        type: values.stressType,
        start_date: values.stressStartDate,
        end_date: values.stressEndDate,
        multiplier:
          values.stressType === 'volatility_spike'
            ? parseLocaleNumber(values.stressVolatilityMultiplier)
            : parseLocaleNumber(values.stressLiquidityPercent) / 100,
      }
    : null;

  return {
    dataset_id: values.dataVersionId,
    tickers: parseTickers(values.instruments),
    period_start: values.dateFrom,
    period_end: values.dateTo,
    initial_capital: parseLocaleNumber(values.initialCapital),
    strategy,
    execution_costs: {
      commission_pct: parseLocaleNumber(values.commissionPercent),
      execution_delay_bars: parseInteger(values.executionDelayBars),
      slippage_pct: parseLocaleNumber(values.slippagePercent),
      max_volume_share: parseLocaleNumber(values.liquidityLimitPercent) / 100,
    },
    stress_scenario: stressScenario,
    seed: parseInteger(values.seed),
  };
}
