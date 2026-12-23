import { getStrategyLabel } from '@/config/strategies';
import type { PassportField, ResearchFormValues } from '@/types';
import { formatResearchPeriod, groupDigits } from '@/utils/format';
import { parseLocaleNumber, parseTickers } from '@/utils/forms/parse';

function formatRuCurrency(value: number): string {
  return `${groupDigits(
    new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value),
  )} ₽`;
}

export function buildPassportFields(
  values: ResearchFormValues,
  datasetName?: string,
  timeframe = '24',
): PassportField[] {
  const capital = parseLocaleNumber(values.initialCapital);
  const capitalLabel = Number.isFinite(capital) && capital > 0 ? formatRuCurrency(capital) : '—';
  const tickers = parseTickers(values.instruments);
  const windowUnit = timeframe === '60' ? 'ч' : timeframe === '1' ? 'мин' : 'д';
  const maUnit = timeframe === '24' ? '' : ` ${windowUnit}`;

  const label = getStrategyLabel(values.strategy);
  const strategyValue =
    values.strategy === 'ma_crossover'
      ? `${label} (${values.shortMa.trim() || '—'}/${values.longMa.trim() || '—'}${maUnit})`
      : values.strategy === 'mean_reversion'
        ? `${label} (${values.meanWindow.trim() || '—'}${windowUnit}, ${values.deviationThreshold.trim() || '—'}σ)`
        : label;

  const fields: PassportField[] = [
    { label: 'Стратегия', value: strategyValue },
    { label: 'Данные', value: datasetName ?? (values.dataVersionId || '—') },
    { label: 'Тикеры', value: tickers.length > 0 ? tickers.join(', ') : '—' },
    { label: 'Период', value: formatResearchPeriod(values.dateFrom, values.dateTo), stacked: true },
    { label: 'Капитал', value: capitalLabel },
  ];

  if (values.stressEnabled) {
    const stressLabel =
      values.stressType === 'volatility_spike'
        ? `Волатильность ×${values.stressVolatilityMultiplier.trim() || '—'}`
        : `Ликвидность ${values.stressLiquidityPercent.trim() || '—'}%`;
    fields.push({ label: 'Стресс', value: stressLabel });
  }

  return fields;
}
