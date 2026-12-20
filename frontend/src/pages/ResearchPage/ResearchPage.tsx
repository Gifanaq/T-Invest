import { useMemo, useState } from 'react';
import type { SubmitEvent } from 'react';
import { generatePath, useNavigate } from 'react-router';

import { PassportPreview } from '@/components/common/PassportPreview';
import { StrategyParams } from '@/components/common/StrategyParams';
import { StrategySelector } from '@/components/common/StrategySelector';
import { Card } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import { ROUTES } from '@/config/routes';
import { mockDataVersions } from '@/mocks';
import type { ResearchFormValues, StressScenarioType } from '@/types';
import {
  cn,
  createInitialRunState,
  getNextRunId,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  sanitizeTickersInput,
  saveResearchRun,
} from '@/utils';

import styles from './ResearchPage.module.css';
import {
  RESEARCH_PERIOD_MAX,
  RESEARCH_PERIOD_MIN,
  STRATEGY_OPTIONS,
  STRESS_SCENARIO_OPTIONS,
  buildPassportFields,
  buildRunConfig,
  createDefaultResearchValues,
  validateResearchForm,
} from './validation';

const DEFAULT_VERSION =
  mockDataVersions.find((version) => version.isActive)?.id ?? mockDataVersions[0]?.id ?? '';

export function ResearchPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState<ResearchFormValues>(() =>
    createDefaultResearchValues(DEFAULT_VERSION),
  );
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(
    () => (submitted ? validateResearchForm(values, mockDataVersions) : {}),
    [submitted, values],
  );
  const errorCount = Object.keys(errors).length;

  const passportFields = useMemo(() => buildPassportFields(values), [values]);

  const updateField = <K extends keyof ResearchFormValues>(
    field: K,
    value: ResearchFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    const validationErrors = validateResearchForm(values, mockDataVersions);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const runId = getNextRunId();
    const config = buildRunConfig(runId, values);
    const initialRun = createInitialRunState(config);
    saveResearchRun(initialRun);

    navigate(generatePath(ROUTES.researchStatus, { id: runId }));
  };

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Новое исследование</h1>
        <p className={styles.subtitle}>
          Все параметры попадут в паспорт запуска — повтор с ним даст идентичный результат
        </p>
      </header>

      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <div className={styles.sections}>
          <Card as="section" heading="01 Стратегия" className={styles.sectionCard}>
            <StrategySelector
              options={STRATEGY_OPTIONS}
              value={values.strategy}
              onChange={(strategy) => updateField('strategy', strategy)}
            />
            <StrategyParams values={values} errors={errors} onChange={updateField} />
          </Card>

          <Card as="section" heading="02 Данные и период" className={styles.sectionCard}>
            <div className={styles.gridTwo}>
              <div className={styles.fieldGroup}>
                <label htmlFor="data-version-select" className={styles.fieldLabel}>
                  Версия данных
                </label>
                <Select
                  id="data-version-select"
                  className={styles.select}
                  value={values.dataVersionId}
                  onChange={(event) => updateField('dataVersionId', event.target.value)}
                >
                  {mockDataVersions.map((version) => (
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
                hint="До 20 тикеров"
                value={values.instruments}
                onChange={(event) =>
                  updateField('instruments', sanitizeTickersInput(event.target.value))
                }
                error={errors.instruments}
              />

              <DateInput
                label="Начало периода"
                min={RESEARCH_PERIOD_MIN}
                max={RESEARCH_PERIOD_MAX}
                value={values.dateFrom}
                onChange={(value) => updateField('dateFrom', value)}
                error={errors.dateFrom}
              />

              <DateInput
                label="Конец периода"
                min={RESEARCH_PERIOD_MIN}
                max={RESEARCH_PERIOD_MAX}
                value={values.dateTo}
                onChange={(value) => updateField('dateTo', value)}
                error={errors.dateTo}
              />
            </div>
          </Card>

          <Card as="section" heading="03 Капитал и издержки" className={styles.sectionCard}>
            <div className={styles.gridThree}>
              <TextField
                label="Начальный капитал, ₽"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={13}
                hint="1 000–1 000 000 000"
                value={values.initialCapital}
                onChange={(event) =>
                  updateField('initialCapital', sanitizeDecimalInput(event.target.value, 2))
                }
                error={errors.initialCapital}
              />
              <TextField
                label="Комиссия, % от объёма"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={6}
                hint="0–5 %"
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
                hint="0–5 %"
                value={values.slippagePercent}
                onChange={(event) =>
                  updateField('slippagePercent', sanitizeDecimalInput(event.target.value, 4))
                }
                error={errors.slippagePercent}
              />
              <TextField
                label="Задержка исполнения, мин"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                hint="0–525 мин"
                value={values.executionDelayMinutes}
                onChange={(event) =>
                  updateField('executionDelayMinutes', sanitizeIntegerInput(event.target.value))
                }
                error={errors.executionDelayMinutes}
              />
              <TextField
                label="Лимит ликвидности, % дн. объёма"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={6}
                hint="0,1–100 %"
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
              <div className={styles.gridThree}>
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
                  min={RESEARCH_PERIOD_MIN}
                  max={RESEARCH_PERIOD_MAX}
                  value={values.stressStartDate}
                  onChange={(value) => updateField('stressStartDate', value)}
                  error={errors.stressStartDate}
                />

                <TextField
                  label="Длительность, торг. дней"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={3}
                  hint="1–252"
                  value={values.stressDurationDays}
                  onChange={(event) =>
                    updateField('stressDurationDays', sanitizeIntegerInput(event.target.value))
                  }
                  error={errors.stressDurationDays}
                />

                {values.stressType === 'volatility_spike' ? (
                  <TextField
                    label="Множитель волатильности"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={5}
                    hint="1,1–10"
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
                    hint="1–99 %"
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
        </div>

        <PassportPreview
          className={styles.sidebar}
          fields={passportFields}
          seed={values.seed}
          seedError={errors.seed}
          onSeedChange={(seed) => updateField('seed', seed)}
          formError={errorCount > 0 ? `Проверьте заполнение полей (${errorCount})` : undefined}
        />
      </form>
    </section>
  );
}
