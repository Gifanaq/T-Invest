import type {
  DataVersion,
  PassportField,
  ResearchFormErrors,
  ResearchFormValues,
  ResearchRunConfig,
  StrategyDefinition,
  StrategyId,
  StressScenarioType,
} from '@/types';

export const RESEARCH_PERIOD_MIN = '2020-01-01';
export const RESEARCH_PERIOD_MAX = '2024-12-31';
export const CODE_VERSION = '0.1.0 · fdcdda7';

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
  executionDelayMinutes: { min: 0, max: 525 },
  liquidityLimitPercent: { min: 0.1, max: 100 },
  stressDurationDays: { min: 1, max: 252 },
  stressVolatilityMultiplier: { min: 1.1, max: 10 },
  stressLiquidityPercent: { min: 1, max: 99 },
  seed: { min: 0, max: 2_147_483_647 },
} as const;

const TICKER_PATTERN = /^[A-Z0-9]{1,12}$/;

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
    executionDelayMinutes: '15',
    liquidityLimitPercent: '10',
    stressEnabled: true,
    stressType: 'volatility_spike',
    stressStartDate: '2022-02-24',
    stressDurationDays: '10',
    stressVolatilityMultiplier: '3,0',
    stressLiquidityPercent: '20',
    seed: '42',
  };
}

/** «sber, GAZP,, sber,» → ['SBER', 'GAZP'] */
export function parseTickers(raw: string): string[] {
  const tickers = raw
    .split(',')
    .map((ticker) => ticker.trim().toUpperCase())
    .filter(Boolean);
  return [...new Set(tickers)];
}

/** Поддерживает запятую как десятичный разделитель и пробелы в качестве разделителя тысяч. */
export function parseLocaleNumber(raw: string): number {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  if (normalized === '') return Number.NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function parseStrictInteger(raw: string): number {
  const normalized = raw.replace(/\s+/g, '');
  if (!/^-?\d+$/.test(normalized)) return Number.NaN;
  const parsed = Number.parseInt(normalized, 10);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
}

function formatRuCurrency(value: number): string {
  return `${new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} ₽`;
}

export function getStrategyLabel(strategy: StrategyId): string {
  return STRATEGY_OPTIONS.find((item) => item.id === strategy)?.label ?? strategy;
}

export function getStrategyTitle(values: ResearchFormValues): string {
  const base = getStrategyLabel(values.strategy);
  if (values.strategy === 'ma_crossover') {
    const shortMa = values.shortMa.trim() || '?';
    const longMa = values.longMa.trim() || '?';
    return `${base} ${shortMa}/${longMa}`;
  }
  if (values.strategy === 'mean_reversion') {
    const win = values.meanWindow.trim() || '?';
    const sigma = values.deviationThreshold.trim() || '?';
    return `${base} ${win}д/${sigma}σ`;
  }
  return base;
}

function validateDateBounds(value: string, emptyMessage: string): string | undefined {
  if (!value) return emptyMessage;
  if (value < RESEARCH_PERIOD_MIN || value > RESEARCH_PERIOD_MAX) {
    return 'Период исследования: 2020–2024';
  }
  return undefined;
}

function estimateTradingDays(dateFrom: string, dateTo: string): number | null {
  const from = Date.parse(dateFrom);
  const to = Date.parse(dateTo);
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return null;
  const calendarDays = Math.floor((to - from) / 86_400_000) + 1;
  return Math.max(1, Math.round((calendarDays * 5) / 7));
}

export function validateResearchForm(
  values: ResearchFormValues,
  versions: readonly DataVersion[],
  availableTickers?: readonly string[],
): ResearchFormErrors {
  const errors: ResearchFormErrors = {};

  // Период исследования (DATA-02: строго 2020–2024 и покрытие выбранной версии)
  const fromError = validateDateBounds(values.dateFrom, 'Укажите начало периода');
  const toError = validateDateBounds(values.dateTo, 'Укажите конец периода');
  if (fromError) errors.dateFrom = fromError;
  if (toError) errors.dateTo = toError;

  let periodTradingDays: number | null = null;
  if (!fromError && !toError) {
    if (values.dateFrom > values.dateTo) {
      errors.dateTo = 'Конец периода раньше начала';
    } else {
      const fromMs = Date.parse(values.dateFrom);
      const toMs = Date.parse(values.dateTo);
      const calendarDays = Math.floor((toMs - fromMs) / 86_400_000) + 1;
      if (calendarDays < RESEARCH_LIMITS.minPeriodDays) {
        errors.dateTo = `Минимум ${RESEARCH_LIMITS.minPeriodDays} дня`;
      } else {
        periodTradingDays = estimateTradingDays(values.dateFrom, values.dateTo);
      }
    }
  }

  // Версия данных и инструменты
  const selectedVersion = versions.find((item) => item.id === values.dataVersionId);
  if (!selectedVersion) {
    errors.dataVersionId = 'Выберите версию данных';
  } else if (!errors.dateFrom && !errors.dateTo) {
    if (values.dateFrom < selectedVersion.periodFrom) {
      errors.dateFrom = `Версия доступна с ${selectedVersion.periodFrom}`;
    }
    if (values.dateTo > selectedVersion.periodTo) {
      errors.dateTo = `Версия доступна по ${selectedVersion.periodTo}`;
    }
  }

  const tickers = parseTickers(values.instruments);
  const invalidTickers = tickers.filter((ticker) => !TICKER_PATTERN.test(ticker));
  if (tickers.length === 0) {
    errors.instruments = 'Укажите хотя бы один тикер';
  } else if (invalidTickers.length > 0) {
    errors.instruments = `Некорректный тикер: ${invalidTickers.join(', ')}`;
  } else if (tickers.length > RESEARCH_LIMITS.maxInstruments) {
    errors.instruments = `Не более ${RESEARCH_LIMITS.maxInstruments} тикеров`;
  } else if (availableTickers) {
    const unavailable = tickers.filter((ticker) => !availableTickers.includes(ticker));
    if (unavailable.length > 0) {
      errors.instruments = `Недоступны в выбранной версии: ${unavailable.join(', ')}`;
    }
  }

  // Стратегия и её параметры
  if (values.strategy === 'ma_crossover') {
    const shortMa = parseStrictInteger(values.shortMa);
    const longMa = parseStrictInteger(values.longMa);
    const shortValid =
      Number.isInteger(shortMa) &&
      shortMa >= RESEARCH_LIMITS.shortMa.min &&
      shortMa <= RESEARCH_LIMITS.shortMa.max;
    const longValid =
      Number.isInteger(longMa) &&
      longMa >= RESEARCH_LIMITS.longMa.min &&
      longMa <= RESEARCH_LIMITS.longMa.max;

    if (!shortValid) {
      errors.shortMa = `Целое от ${RESEARCH_LIMITS.shortMa.min} до ${RESEARCH_LIMITS.shortMa.max}`;
    }
    if (!longValid) {
      errors.longMa = `Целое от ${RESEARCH_LIMITS.longMa.min} до ${RESEARCH_LIMITS.longMa.max}`;
    }
    if (shortValid && longValid) {
      if (shortMa >= longMa) {
        errors.shortMa = 'Должна быть меньше длинной';
      } else if (periodTradingDays !== null && longMa > periodTradingDays) {
        errors.longMa = `Не больше длины периода (~${periodTradingDays} торг. дн.)`;
      }
    }
  } else if (values.strategy === 'mean_reversion') {
    const windowDays = parseStrictInteger(values.meanWindow);
    const threshold = parseLocaleNumber(values.deviationThreshold);
    const windowValid =
      Number.isInteger(windowDays) &&
      windowDays >= RESEARCH_LIMITS.meanWindow.min &&
      windowDays <= RESEARCH_LIMITS.meanWindow.max;

    if (!windowValid) {
      errors.meanWindow = `Целое от ${RESEARCH_LIMITS.meanWindow.min} до ${RESEARCH_LIMITS.meanWindow.max}`;
    } else if (periodTradingDays !== null && windowDays > periodTradingDays) {
      errors.meanWindow = `Не больше длины периода (~${periodTradingDays} торг. дн.)`;
    }

    if (
      !Number.isFinite(threshold) ||
      threshold < RESEARCH_LIMITS.deviationThreshold.min ||
      threshold > RESEARCH_LIMITS.deviationThreshold.max
    ) {
      errors.deviationThreshold = 'От 0,1 до 10 σ';
    }
  }

  // Капитал и издержки (ACC-04, ACC-06, ACC-07)
  const capital = parseLocaleNumber(values.initialCapital);
  if (
    !Number.isFinite(capital) ||
    capital < RESEARCH_LIMITS.initialCapital.min ||
    capital > RESEARCH_LIMITS.initialCapital.max
  ) {
    errors.initialCapital = 'От 1 000 до 1 000 000 000 ₽';
  }

  const commission = parseLocaleNumber(values.commissionPercent);
  if (
    !Number.isFinite(commission) ||
    commission < RESEARCH_LIMITS.commissionPercent.min ||
    commission > RESEARCH_LIMITS.commissionPercent.max
  ) {
    errors.commissionPercent = `От 0 до ${RESEARCH_LIMITS.commissionPercent.max} %`;
  }

  const slippage = parseLocaleNumber(values.slippagePercent);
  if (
    !Number.isFinite(slippage) ||
    slippage < RESEARCH_LIMITS.slippagePercent.min ||
    slippage > RESEARCH_LIMITS.slippagePercent.max
  ) {
    errors.slippagePercent = `От 0 до ${RESEARCH_LIMITS.slippagePercent.max} %`;
  }

  const delay = parseStrictInteger(values.executionDelayMinutes);
  if (
    !Number.isInteger(delay) ||
    delay < RESEARCH_LIMITS.executionDelayMinutes.min ||
    delay > RESEARCH_LIMITS.executionDelayMinutes.max
  ) {
    errors.executionDelayMinutes = `Целое от 0 до ${RESEARCH_LIMITS.executionDelayMinutes.max} мин`;
  }

  const liquidity = parseLocaleNumber(values.liquidityLimitPercent);
  if (
    !Number.isFinite(liquidity) ||
    liquidity < RESEARCH_LIMITS.liquidityLimitPercent.min ||
    liquidity > RESEARCH_LIMITS.liquidityLimitPercent.max
  ) {
    errors.liquidityLimitPercent = 'От 0,1 до 100 %';
  }

  // Стресс-сценарий (ST-01)
  if (values.stressEnabled) {
    if (!values.stressStartDate) {
      errors.stressStartDate = 'Укажите дату начала';
    } else if (
      values.stressStartDate < RESEARCH_PERIOD_MIN ||
      values.stressStartDate > RESEARCH_PERIOD_MAX
    ) {
      errors.stressStartDate = 'Период данных: 2020–2024';
    } else if (
      values.dateFrom &&
      values.dateTo &&
      values.dateFrom <= values.dateTo &&
      (values.stressStartDate < values.dateFrom || values.stressStartDate > values.dateTo)
    ) {
      errors.stressStartDate = 'Вне выбранного периода';
    }

    const duration = parseStrictInteger(values.stressDurationDays);
    const remainingTradingDays =
      !errors.stressStartDate && !errors.dateTo
        ? estimateTradingDays(values.stressStartDate, values.dateTo)
        : null;

    if (
      !Number.isInteger(duration) ||
      duration < RESEARCH_LIMITS.stressDurationDays.min ||
      duration > RESEARCH_LIMITS.stressDurationDays.max
    ) {
      errors.stressDurationDays = `Целое от 1 до ${RESEARCH_LIMITS.stressDurationDays.max}`;
    } else if (remainingTradingDays !== null && duration > remainingTradingDays) {
      errors.stressDurationDays = `Не больше остатка периода (~${remainingTradingDays} торг. дн.)`;
    } else if (periodTradingDays !== null && duration > periodTradingDays) {
      errors.stressDurationDays = `Не больше длины периода (~${periodTradingDays} торг. дн.)`;
    }

    if (values.stressType === 'volatility_spike') {
      const multiplier = parseLocaleNumber(values.stressVolatilityMultiplier);
      if (
        !Number.isFinite(multiplier) ||
        multiplier < RESEARCH_LIMITS.stressVolatilityMultiplier.min ||
        multiplier > RESEARCH_LIMITS.stressVolatilityMultiplier.max
      ) {
        errors.stressVolatilityMultiplier = 'От 1,1 до 10';
      }
    } else {
      const dropPercent = parseLocaleNumber(values.stressLiquidityPercent);
      if (
        !Number.isFinite(dropPercent) ||
        dropPercent < RESEARCH_LIMITS.stressLiquidityPercent.min ||
        dropPercent > RESEARCH_LIMITS.stressLiquidityPercent.max
      ) {
        errors.stressLiquidityPercent = 'От 1 до 99 %';
      }
    }
  }

  // Seed (MET-02, NFR-01: детерминированный int32)
  const seed = parseStrictInteger(values.seed);
  if (
    !Number.isInteger(seed) ||
    seed < RESEARCH_LIMITS.seed.min ||
    seed > RESEARCH_LIMITS.seed.max
  ) {
    errors.seed = 'Целое от 0 до 2 147 483 647';
  }

  return errors;
}

export function buildPassportFields(
  values: ResearchFormValues,
  datasetName?: string,
): PassportField[] {
  const capital = parseLocaleNumber(values.initialCapital);
  const capitalLabel = Number.isFinite(capital) && capital > 0 ? formatRuCurrency(capital) : '—';
  const tickers = parseTickers(values.instruments);

  const strategyValue =
    values.strategy === 'ma_crossover'
      ? `MA Crossover (${values.shortMa.trim() || '—'}/${values.longMa.trim() || '—'})`
      : values.strategy === 'mean_reversion'
        ? `Mean Reversion (${values.meanWindow.trim() || '—'}д, ${values.deviationThreshold.trim() || '—'}σ)`
        : 'Buy & Hold';

  const periodValue =
    values.dateFrom && values.dateTo ? `${values.dateFrom} — ${values.dateTo}` : '—';

  const fields: PassportField[] = [
    { label: 'Стратегия', value: strategyValue },
    { label: 'Данные', value: datasetName ?? (values.dataVersionId || '—') },
    { label: 'Тикеры', value: tickers.length > 0 ? tickers.join(', ') : '—' },
    { label: 'Период', value: periodValue },
    { label: 'Капитал', value: capitalLabel },
  ];

  if (values.stressEnabled) {
    const stressLabel =
      values.stressType === 'volatility_spike'
        ? `Волатильность ×${values.stressVolatilityMultiplier.trim() || '—'}`
        : `Ликвидность ${values.stressLiquidityPercent.trim() || '—'}%`;
    fields.push({ label: 'Стресс', value: stressLabel });
  }

  fields.push({ label: 'Версия кода', value: CODE_VERSION });
  return fields;
}

export function buildRunConfig(id: string, values: ResearchFormValues): ResearchRunConfig {
  return {
    id,
    strategy: values.strategy,
    strategyTitle: getStrategyTitle(values),
    dataVersionId: values.dataVersionId,
    instruments: parseTickers(values.instruments),
    dateFrom: values.dateFrom,
    dateTo: values.dateTo,
    initialCapital: Math.round(parseLocaleNumber(values.initialCapital) * 100) / 100,
    commissionPercent: parseLocaleNumber(values.commissionPercent),
    slippagePercent: parseLocaleNumber(values.slippagePercent),
    executionDelayMinutes: parseStrictInteger(values.executionDelayMinutes),
    liquidityLimitPercent: parseLocaleNumber(values.liquidityLimitPercent),
    stressEnabled: values.stressEnabled,
    stressType: values.stressType,
    stressStartDate: values.stressStartDate,
    stressDurationDays: parseStrictInteger(values.stressDurationDays),
    stressVolatilityMultiplier: parseLocaleNumber(values.stressVolatilityMultiplier),
    stressLiquidityPercent: parseLocaleNumber(values.stressLiquidityPercent),
    seed: parseStrictInteger(values.seed),
    codeVersion: CODE_VERSION,
    ...(values.strategy === 'ma_crossover'
      ? {
          shortMa: parseStrictInteger(values.shortMa),
          longMa: parseStrictInteger(values.longMa),
        }
      : {}),
    ...(values.strategy === 'mean_reversion'
      ? {
          meanWindow: parseStrictInteger(values.meanWindow),
          deviationThreshold: parseLocaleNumber(values.deviationThreshold),
        }
      : {}),
  };
}
