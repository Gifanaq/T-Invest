import { useEffect, useMemo, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { generatePath, useLocation, useNavigate } from 'react-router';
import type { SimulationPassportResponse } from '@/types';
import { fromPassport } from './fromPassport';

import { PassportPreview } from '@/components/common/PassportPreview';
import { StrategyParams } from '@/components/common/StrategyParams';
import { StrategySelector } from '@/components/common/StrategySelector';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import fieldGrid from '@/components/ui/TextField/fieldGrid.module.css';
import { GroupedNumberField } from '@/components/ui/TextField/GroupedNumberField';
import { ROUTES } from '@/config/routes';
import { createRun } from '@/services/api';
import { ApiError } from '@/services/api/errors';
import { useDatasetStore } from '@/stores';
import type { ResearchFormErrors, ResearchFormValues, StressScenarioType } from '@/types';
import { cn, sanitizeDecimalInput, sanitizeTickersInput, toDataVersion } from '@/utils';

import styles from './ResearchPage.module.css';
import { toRunRequest } from './toRunRequest';
import {
  RESEARCH_PERIOD_MAX,
  RESEARCH_PERIOD_MIN,
  STRATEGY_OPTIONS,
  STRESS_SCENARIO_OPTIONS,
  buildPassportFields,
  createDefaultResearchValues,
  validateResearchForm,
} from './validation';

function mapIssues(error: ApiError, values: ResearchFormValues): ResearchFormErrors {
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

function fitDateRange(values: ResearchFormValues, from: string, to: string) {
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

export function ResearchPage() {
  const navigate = useNavigate();
  const { state } = useLocation() as {
    state: { passport: SimulationPassportResponse; originalId: string } | null;
  };
  const passport = state?.passport;
  const {
    datasets,
    selectedId,
    securities,
    status,
    error,
    securitiesStatus,
    securitiesError,
    selectDataset,
    loadDatasets,
    loadSecurities,
  } = useDatasetStore();
  const versions = useMemo(
    () =>
      datasets
        .filter((dataset) => dataset.status === 'ready')
        .map((dataset) => toDataVersion(dataset, selectedId)),
    [datasets, selectedId],
  );
  const selectedVersion = versions.find((version) => version.id === selectedId);
  const timeframe = selectedVersion?.timeframe;
  const intraday = timeframe === '60' || timeframe === '1';
  const barUnit = timeframe === '60' ? 'часовых баров' : 'минутных баров';
  const expiryHint = 'Заявки не переносятся на следующий торговый день';
  const availableTickers = useMemo(
    () =>
      securities
        .filter((security) => security.is_tradable && security.ticker !== 'IMOEX')
        .map((security) => security.ticker),
    [securities],
  );
  const [draft, setValues] = useState<ResearchFormValues>(() => {
    if (passport) return fromPassport(passport);
    const defaults = createDefaultResearchValues(selectedVersion?.id ?? '');
    return selectedVersion
      ? {
          ...defaults,
          ...fitDateRange(defaults, selectedVersion.periodFrom, selectedVersion.periodTo),
        }
      : defaults;
  });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const [serverErrors, setServerErrors] = useState<ResearchFormErrors>({});
  const [failure, setFailure] = useState<string>();
  const clearFailure = () => {
    setServerErrors({});
    setFailure(undefined);
  };
  const selectedName = selectedVersion?.name;
  const periodMin = selectedVersion?.periodFrom ?? RESEARCH_PERIOD_MIN;
  const periodMax = selectedVersion?.periodTo ?? RESEARCH_PERIOD_MAX;
  const missingSource =
    !!passport &&
    status === 'ready' &&
    !versions.some((version) => version.id === passport.dataset_id);
  useEffect(() => {
    if (passport && status === 'ready' && !missingSource) selectDataset(passport.dataset_id);
  }, [passport, status, missingSource, selectDataset]);

  const ready =
    (!passport || passport.dataset_id === selectedId) &&
    !missingSource &&
    status === 'ready' &&
    !!selectedVersion &&
    securitiesStatus === 'ready' &&
    availableTickers.length > 0;
  const values = useMemo(
    () => ({ ...draft, dataVersionId: selectedId ?? '' }),
    [draft, selectedId],
  );

  if (!passport && selectedVersion && draft.dataVersionId !== selectedVersion.id) {
    setValues({
      ...draft,
      ...fitDateRange(draft, periodMin, periodMax),
      dataVersionId: selectedVersion.id,
    });
  }

  const localErrors = useMemo(
    () => (submitted ? validateResearchForm(values, versions, availableTickers, timeframe) : {}),
    [submitted, values, versions, availableTickers, timeframe],
  );
  const errors = { ...serverErrors, ...localErrors };
  const errorCount = Object.keys(errors).length;

  const passportFields = useMemo(
    () => buildPassportFields(values, selectedName, timeframe),
    [values, selectedName, timeframe],
  );

  const updateField = <K extends keyof ResearchFormValues>(
    field: K,
    value: ResearchFormValues[K],
  ) => {
    clearFailure();
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    setSubmitted(true);

    if (!ready) return;
    const validationErrors = validateResearchForm(values, versions, availableTickers, timeframe);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    pending.current = true;
    setSending(true);
    clearFailure();
    try {
      const run = await createRun(toRunRequest(values));
      navigate(generatePath(ROUTES.researchStatus, { id: run.id }), {
        state: passport ? { originalId: state?.originalId } : null,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerErrors(mapIssues(error, values));
      }
      setFailure(error instanceof Error ? error.message : 'Не удалось запустить исследование');
    } finally {
      pending.current = false;
      setSending(false);
    }
  };

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{passport ? 'Повтор по паспорту' : 'Новое исследование'}</h1>
        {missingSource && (
          <p role="alert" className={styles.fieldError}>
            Исходная версия {passport?.dataset_version} недоступна. Повтор невозможен.
          </p>
        )}
        <p className={styles.subtitle}>
          Все параметры попадут в паспорт запуска — повтор с ним даст идентичный результат
        </p>
      </header>

      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <fieldset className={styles.sections} disabled={sending}>
          <Card as="section" heading="01 Стратегия" className={styles.sectionCard}>
            <StrategySelector
              options={STRATEGY_OPTIONS}
              value={values.strategy}
              onChange={(strategy) => updateField('strategy', strategy)}
            />
            <StrategyParams
              values={values}
              errors={errors}
              onChange={updateField}
              timeframe={timeframe}
            />
          </Card>

          <Card as="section" heading="02 Данные и период" className={styles.sectionCard}>
            {(status === 'idle' || status === 'loading') && (
              <p role="status" className={styles.disabledHint}>
                Загрузка версий данных...
              </p>
            )}
            {status === 'error' && (
              <div role="alert" className={styles.fieldGroup}>
                <p className={styles.fieldError}>{error}</p>
                <Button variant="secondary" onClick={() => void loadDatasets()}>
                  Повторить
                </Button>
              </div>
            )}
            {status === 'ready' && versions.length === 0 && (
              <p className={styles.disabledHint}>
                Нет готовых версий данных. Подготовьте версию на сервере.
              </p>
            )}
            <div className={cn(styles.gridTwo, fieldGrid.fields)}>
              <div className={styles.fieldGroup}>
                <label htmlFor="data-version-select" className={styles.fieldLabel}>
                  Версия данных
                </label>
                <Select
                  id="data-version-select"
                  className={styles.select}
                  value={passport?.dataset_id ?? values.dataVersionId}
                  disabled={!!passport || status !== 'ready' || versions.length === 0}
                  onChange={(event) => {
                    clearFailure();
                    selectDataset(event.target.value);
                  }}
                >
                  {missingSource && (
                    <option value={passport?.dataset_id}>{passport?.dataset_version}</option>
                  )}
                  {!selectedVersion && !missingSource && (
                    <option value="">Нет готовых версий</option>
                  )}
                  {versions.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.name}
                    </option>
                  ))}
                </Select>
                {errors.dataVersionId && (
                  <p className={styles.fieldError}>{errors.dataVersionId}</p>
                )}
              </div>

              <TextField
                label="Инструменты"
                placeholder="SBER, GAZP, LKOH"
                autoComplete="off"
                spellCheck={false}
                hint={
                  securitiesStatus === 'ready'
                    ? availableTickers.length
                      ? `Доступны: ${availableTickers.join(', ')}`
                      : 'Нет торгуемых инструментов'
                    : 'Загрузка инструментов...'
                }
                disabled={!ready}
                value={values.instruments}
                onChange={(event) =>
                  updateField('instruments', sanitizeTickersInput(event.target.value))
                }
                error={errors.instruments}
              />

              <DateInput
                label="Начало периода"
                min={periodMin}
                max={periodMax}
                value={values.dateFrom}
                onChange={(value) => updateField('dateFrom', value)}
                error={errors.dateFrom}
              />

              <DateInput
                label="Конец периода"
                min={periodMin}
                max={periodMax}
                value={values.dateTo}
                onChange={(value) => updateField('dateTo', value)}
                error={errors.dateTo}
              />
            </div>
            {securitiesStatus === 'error' && (
              <div role="alert" className={styles.fieldGroup}>
                <p className={styles.fieldError}>{securitiesError}</p>
                <Button variant="secondary" onClick={() => void loadSecurities()}>
                  Повторить загрузку инструментов
                </Button>
              </div>
            )}
          </Card>

          <Card as="section" heading="03 Капитал и издержки" className={styles.sectionCard}>
            <div className={cn(styles.gridThree, fieldGrid.fields)}>
              <GroupedNumberField
                label="Начальный капитал, ₽"
                decimals={2}
                hint="1 000 - 1 000 000 000"
                value={values.initialCapital}
                onChange={(value) => updateField('initialCapital', value)}
                error={errors.initialCapital}
              />
              <TextField
                label="Комиссия, % от объёма"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={6}
                hint="0 - 5%"
                value={values.commissionPercent}
                onChange={(event) =>
                  updateField('commissionPercent', sanitizeDecimalInput(event.target.value, 4))
                }
                error={errors.commissionPercent}
              />
              <TextField
                label="Проскальзывание, %"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={6}
                hint="0 - 5%"
                value={values.slippagePercent}
                onChange={(event) =>
                  updateField('slippagePercent', sanitizeDecimalInput(event.target.value, 4))
                }
                error={errors.slippagePercent}
              />
              <GroupedNumberField
                label={
                  intraday ? `Задержка исполнения, ${barUnit}` : 'Задержка исполнения, торг. дней'
                }
                maxDigits={16}
                title={intraday ? expiryHint : undefined}
                hint={
                  intraday
                    ? `0 - без задержки, 1 - через ${timeframe === '60' ? 'час' : 'минуту'}`
                    : expiryHint
                }
                value={values.executionDelayBars}
                onChange={(value) => updateField('executionDelayBars', value)}
                error={errors.executionDelayBars}
              />
              <TextField
                label={
                  intraday ? 'Лимит ликвидности, % объёма бара' : 'Лимит ликвидности, % дн. объёма'
                }
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={6}
                hint="0,1 - 100%"
                value={values.liquidityLimitPercent}
                onChange={(event) =>
                  updateField('liquidityLimitPercent', sanitizeDecimalInput(event.target.value, 2))
                }
                error={errors.liquidityLimitPercent}
              />
            </div>

            <div className={styles.noteBox}>
              <p className={styles.noteText}>
                Сверх лимита заявка исполняется частично, остаток аннулируется в конце торгового
                дня. Шорты и плечо недоступны.
              </p>
            </div>
          </Card>

          <Card
            as="section"
            heading="04 Стресс-сценарий"
            className={styles.sectionCard}
            meta={
              <button
                type="button"
                role="switch"
                aria-checked={values.stressEnabled}
                aria-label="Стресс-сценарий"
                className={styles.toggleButton}
                onClick={() => updateField('stressEnabled', !values.stressEnabled)}
              >
                <span
                  className={cn(styles.toggleTrack, values.stressEnabled && styles.toggleTrackOn)}
                  aria-hidden="true"
                >
                  <span className={styles.toggleThumb} />
                </span>
                <span className={styles.toggleLabel}>
                  {values.stressEnabled ? 'Включён' : 'Выключен'}
                </span>
              </button>
            }
          >
            {values.stressEnabled ? (
              <div className={cn(styles.gridThree, fieldGrid.fields)}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="stress-type-select" className={styles.fieldLabel}>
                    Тип аномалии
                  </label>
                  <Select
                    id="stress-type-select"
                    className={styles.select}
                    value={values.stressType}
                    onChange={(event) =>
                      updateField('stressType', event.target.value as StressScenarioType)
                    }
                  >
                    {STRESS_SCENARIO_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <DateInput
                  label="Начало"
                  min={values.dateFrom || periodMin}
                  max={values.dateTo || periodMax}
                  value={values.stressStartDate}
                  onChange={(value) => updateField('stressStartDate', value)}
                  error={errors.stressStartDate}
                />

                <DateInput
                  label="Окончание"
                  min={values.stressStartDate || values.dateFrom || periodMin}
                  max={values.dateTo || periodMax}
                  value={values.stressEndDate}
                  onChange={(value) => updateField('stressEndDate', value)}
                  error={errors.stressEndDate}
                />

                {values.stressType === 'volatility_spike' ? (
                  <TextField
                    label="Множитель волатильности"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={5}
                    hint="1,1 - 10"
                    value={values.stressVolatilityMultiplier}
                    onChange={(event) =>
                      updateField(
                        'stressVolatilityMultiplier',
                        sanitizeDecimalInput(event.target.value, 2),
                      )
                    }
                    error={errors.stressVolatilityMultiplier}
                  />
                ) : (
                  <TextField
                    label="Доля ликвидности, %"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={5}
                    hint="1 - 99%"
                    value={values.stressLiquidityPercent}
                    onChange={(event) =>
                      updateField(
                        'stressLiquidityPercent',
                        sanitizeDecimalInput(event.target.value, 2),
                      )
                    }
                    error={errors.stressLiquidityPercent}
                  />
                )}
              </div>
            ) : (
              <p className={styles.disabledHint}>
                Стресс-сценарий выключен. Расчёт выполнится на исходных исторических данных.
              </p>
            )}
          </Card>
        </fieldset>

        <PassportPreview
          className={styles.sidebar}
          fields={passportFields}
          seed={values.seed}
          seedError={errors.seed}
          onSeedChange={(seed) => updateField('seed', seed)}
          formError={
            failure ?? (errorCount > 0 ? `Проверьте заполнение полей (${errorCount})` : undefined)
          }
          disabled={!ready || sending}
        />
      </form>
    </section>
  );
}
