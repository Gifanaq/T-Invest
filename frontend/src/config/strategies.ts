import type { StrategyDefinition, StrategyId } from '@/types';

export const STRATEGY_OPTIONS: readonly StrategyDefinition[] = [
  {
    id: 'buy_and_hold',
    label: 'Buy & Hold',
    description: 'Покупка в начале периода и удержание до конца',
  },
  {
    id: 'ma_crossover',
    label: 'MA Crossover',
    description: 'Сигналы на пересечении короткой и длинной скользящих средних',
  },
  {
    id: 'mean_reversion',
    label: 'Mean Reversion',
    description: 'Вход при отклонении цены от среднего, выход при возврате',
  },
];

export function getStrategyLabel(strategy: StrategyId): string {
  return STRATEGY_OPTIONS.find((item) => item.id === strategy)?.label ?? strategy;
}
