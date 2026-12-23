import { RESEARCH_LIMITS, RESEARCH_PERIOD_MAX, RESEARCH_PERIOD_MIN } from '@/config/research';
import type { DataVersion, ResearchFormErrors, ResearchFormValues } from '@/types';
import {
  parseLocaleNumber,
  parseStrictInteger,
  parseTickers,
  TICKER_PATTERN,
} from '@/utils/forms/parse';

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
  timeframe = '24',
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
      } else if (timeframe === '24') {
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
  } else if (
    tickers.length !== values.instruments.split(',').filter((item) => item.trim()).length
  ) {
    errors.instruments = 'Тикеры не должны повторяться';
  } else if (tickers.includes('IMOEX')) {
    errors.instruments = 'IMOEX нельзя добавить как отдельный инструмент';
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
    errors.commissionPercent = `От 0 до ${RESEARCH_LIMITS.commissionPercent.max}%`;
  }

  const slippage = parseLocaleNumber(values.slippagePercent);
  if (
    !Number.isFinite(slippage) ||
    slippage < RESEARCH_LIMITS.slippagePercent.min ||
    slippage > RESEARCH_LIMITS.slippagePercent.max
  ) {
    errors.slippagePercent = `От 0 до ${RESEARCH_LIMITS.slippagePercent.max}%`;
  }

  const delay = parseStrictInteger(values.executionDelayBars);
  if (!Number.isInteger(delay) || delay < RESEARCH_LIMITS.executionDelayBars.min) {
    errors.executionDelayBars = 'Целое число от 0';
  }

  const allocation = parseLocaleNumber(values.allocationPercent);
  if (
    values.strategy === 'buy_and_hold' &&
    (!Number.isFinite(allocation) ||
      allocation <= RESEARCH_LIMITS.allocationPercent.min ||
      allocation > RESEARCH_LIMITS.allocationPercent.max)
  ) {
    errors.allocationPercent = 'Больше 0 и не больше 100%';
  }

  const liquidity = parseLocaleNumber(values.liquidityLimitPercent);
  if (
    !Number.isFinite(liquidity) ||
    liquidity < RESEARCH_LIMITS.liquidityLimitPercent.min ||
    liquidity > RESEARCH_LIMITS.liquidityLimitPercent.max
  ) {
    errors.liquidityLimitPercent = 'От 0,1 до 100%';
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

    if (!values.stressEndDate) {
      errors.stressEndDate = 'Укажите дату окончания';
    } else if (
      values.stressEndDate < RESEARCH_PERIOD_MIN ||
      values.stressEndDate > RESEARCH_PERIOD_MAX
    ) {
      errors.stressEndDate = 'Период данных: 2020–2024';
    } else if (values.stressEndDate < values.stressStartDate) {
      errors.stressEndDate = 'Окончание раньше начала';
    } else if (values.stressEndDate < values.dateFrom || values.stressEndDate > values.dateTo) {
      errors.stressEndDate = 'Вне выбранного периода';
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
        errors.stressLiquidityPercent = 'От 1 до 99%';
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
