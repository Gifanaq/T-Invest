import { TextField } from '@/components/ui/TextField';
import type { ResearchFormErrors, ResearchFormValues } from '@/types';
import { sanitizeDecimalInput, sanitizeIntegerInput } from '@/utils';

import styles from './StrategyParams.module.css';

interface StrategyParamsProps {
  values: ResearchFormValues;
  errors: ResearchFormErrors;
  onChange: <K extends keyof ResearchFormValues>(field: K, value: ResearchFormValues[K]) => void;
  disabled?: boolean;
}

export function StrategyParams({
  values,
  errors,
  onChange,
  disabled = false,
}: StrategyParamsProps) {
  if (values.strategy === 'buy_and_hold') {
    return (
      <div className={styles.noteBox}>
        <TextField
          label="Доля капитала, %"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          hint="Больше 0 и до 100 % включительно"
          value={values.allocationPercent}
          onChange={(event) =>
            onChange('allocationPercent', sanitizeDecimalInput(event.target.value, 2))
          }
          error={errors.allocationPercent}
          disabled={disabled}
        />
        <p className={styles.noteText}>
          Покупка выбранных инструментов и удержание до конца периода.
        </p>
      </div>
    );
  }

  if (values.strategy === 'ma_crossover') {
    return (
      <div className={styles.grid}>
        <TextField
          label="Короткая MA, дней"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          hint="1–250"
          value={values.shortMa}
          onChange={(event) => onChange('shortMa', sanitizeIntegerInput(event.target.value))}
          error={errors.shortMa}
          disabled={disabled}
        />
        <TextField
          label="Длинная MA, дней"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          hint="2–500"
          value={values.longMa}
          onChange={(event) => onChange('longMa', sanitizeIntegerInput(event.target.value))}
          error={errors.longMa}
          disabled={disabled}
        />
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      <TextField
        label="Окно среднего, дней"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={3}
        hint="2–250"
        value={values.meanWindow}
        onChange={(event) => onChange('meanWindow', sanitizeIntegerInput(event.target.value))}
        error={errors.meanWindow}
        disabled={disabled}
      />
      <TextField
        label="Порог отклонения, σ"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        maxLength={5}
        hint="0,1–10"
        value={values.deviationThreshold}
        onChange={(event) =>
          onChange('deviationThreshold', sanitizeDecimalInput(event.target.value, 2))
        }
        error={errors.deviationThreshold}
        disabled={disabled}
      />
    </div>
  );
}
