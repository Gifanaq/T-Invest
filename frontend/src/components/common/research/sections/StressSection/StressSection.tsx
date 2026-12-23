import { Card } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { FieldGrid } from '@/components/ui/FieldGrid';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import { STRESS_SCENARIO_OPTIONS } from '@/config/research';
import type { StressScenarioType } from '@/types';
import { cn } from '@/utils/cn';
import { sanitizeDecimalInput } from '@/utils/forms/input';

import type { ResearchSectionProps } from '../ResearchSectionProps';
import styles from '../ResearchSections.module.css';
import local from './StressSection.module.css';

export function StressSection({
  values,
  errors,
  updateField,
  periodMin,
  periodMax,
}: ResearchSectionProps & { periodMin: string; periodMax: string }) {
  return (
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
          className={local.toggleButton}
          onClick={() => updateField('stressEnabled', !values.stressEnabled)}
        >
          <span
            className={cn(local.toggleTrack, values.stressEnabled && local.toggleTrackOn)}
            aria-hidden="true"
          >
            <span className={local.toggleThumb} />
          </span>
          <span className={local.toggleLabel}>{values.stressEnabled ? 'Включён' : 'Выключен'}</span>
        </button>
      }
    >
      {values.stressEnabled ? (
        <FieldGrid className={styles.gridThree}>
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
                updateField('stressLiquidityPercent', sanitizeDecimalInput(event.target.value, 2))
              }
              error={errors.stressLiquidityPercent}
            />
          )}
        </FieldGrid>
      ) : (
        <p className={styles.disabledHint}>
          Стресс-сценарий выключен. Расчёт выполнится на исходных исторических данных.
        </p>
      )}
    </Card>
  );
}
