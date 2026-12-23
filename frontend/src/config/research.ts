import type { ResearchFormValues, StressScenarioType } from '@/types';

export const RESEARCH_PERIOD_MIN = '2020-01-01';
export const RESEARCH_PERIOD_MAX = '2024-12-31';

/**
 * Допустимые границы параметров исследования для устойчивости расчётов,
 * детерминированности (int32 seed) и честной проверки стратегий.
 */
export const RESEARCH_LIMITS = {
  shortMa: { min: 1, max: 250 },
  longMa: { min: 2, max: 500 },
  meanWindow: { min: 2, max: 250 },
  deviationThreshold: { min: 0.1, max: 10 },
  maxInstruments: 20,
  minPeriodDays: 2,
  initialCapital: { min: 1_000, max: 1_000_000_000 },
  commissionPercent: { min: 0, max: 5 },
  slippagePercent: { min: 0, max: 5 },
  executionDelayBars: { min: 0 },
  allocationPercent: { min: 0, max: 100 },
  liquidityLimitPercent: { min: 0.1, max: 100 },
  stressVolatilityMultiplier: { min: 1.1, max: 10 },
  stressLiquidityPercent: { min: 1, max: 99 },
  seed: { min: 0, max: 2_147_483_647 },
} as const;

export const STRESS_SCENARIO_OPTIONS: readonly { value: StressScenarioType; label: string }[] = [
  { value: 'volatility_spike', label: 'Скачок волатильности' },
  { value: 'liquidity_drop', label: 'Дефицит ликвидности' },
];

export function createDefaultResearchValues(dataVersionId: string): ResearchFormValues {
  return {
    strategy: 'ma_crossover',
    shortMa: '20',
    longMa: '50',
    meanWindow: '20',
    deviationThreshold: '2,0',
    dataVersionId,
    instruments: 'SBER, GAZP, LKOH',
    dateFrom: '2021-01-04',
    dateTo: '2023-12-29',
    initialCapital: '1000000,00',
    commissionPercent: '0,05',
    slippagePercent: '0,10',
    executionDelayBars: '0',
    allocationPercent: '100',
    liquidityLimitPercent: '10',
    stressEnabled: true,
    stressType: 'volatility_spike',
    stressStartDate: '2022-02-24',
    stressEndDate: '2022-03-10',
    stressVolatilityMultiplier: '3,0',
    stressLiquidityPercent: '20',
    seed: '42',
  };
}
