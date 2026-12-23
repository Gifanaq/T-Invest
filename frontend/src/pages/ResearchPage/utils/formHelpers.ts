import type { ApiError } from '@/services/api/errors';
import type { ResearchFormErrors, ResearchFormValues } from '@/types';

export function mapIssues(error: ApiError, values: ResearchFormValues): ResearchFormErrors {
  const fields: Record<string, keyof ResearchFormValues> = {
    dataset_id: 'dataVersionId',
    tickers: 'instruments',
    period_start: 'dateFrom',
    period_end: 'dateTo',
    initial_capital: 'initialCapital',
    seed: 'seed',
    allocation_pct: 'allocationPercent',
    fast_window: 'shortMa',
    slow_window: 'longMa',
    window: 'meanWindow',
    z_score_threshold: 'deviationThreshold',
    commission_pct: 'commissionPercent',
    slippage_pct: 'slippagePercent',
    execution_delay_bars: 'executionDelayBars',
    max_volume_share: 'liquidityLimitPercent',
    start_date: 'stressStartDate',
    end_date: 'stressEndDate',
    multiplier:
      values.stressType === 'liquidity_drop'
        ? 'stressLiquidityPercent'
        : 'stressVolatilityMultiplier',
  };
  const errors: ResearchFormErrors = {};
  for (const issue of error.issues) {
    const field = issue.loc.map((key) => fields[key]).find(Boolean);
    if (field) errors[field] = issue.msg;
  }
  return errors;
}

export function fitDateRange(values: ResearchFormValues, from: string, to: string) {
  let dateFrom = values.dateFrom < from || values.dateFrom > to ? from : values.dateFrom;
  let dateTo = values.dateTo > to || values.dateTo < from ? to : values.dateTo;
  if (dateFrom >= dateTo) {
    dateFrom = from;
    dateTo = to;
  }
  const { stressStartDate, stressEndDate } = values;
  if (stressStartDate >= dateFrom && stressEndDate <= dateTo && stressStartDate <= stressEndDate) {
    return { dateFrom, dateTo };
  }

  const duration = Date.parse(stressEndDate) - Date.parse(stressStartDate);
  const start = Date.parse(dateFrom);
  const end = Date.parse(dateTo);
  const span = Number.isFinite(duration) && duration >= 0 ? Math.min(duration, end - start) : 0;
  const adjustedStart = stressStartDate > dateFrom ? end - span : start;
  return {
    dateFrom,
    dateTo,
    stressStartDate: new Date(adjustedStart).toISOString().slice(0, 10),
    stressEndDate: new Date(adjustedStart + span).toISOString().slice(0, 10),
  };
}
