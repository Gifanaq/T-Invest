import { useState } from 'react';
import type { SubmitEvent, ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { DateInput } from '@/components/ui/DateInput';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { TextField } from '@/components/ui/TextField';
import type { DataLoadParams } from '@/types';
import { cn } from '@/utils/cn';
import { sanitizeTickersInput } from '@/utils/forms/input';
import { parseTickers } from '@/utils/forms/parse';

import styles from './DataLoadForm.module.css';
import { DEFAULT_VALUES, PERIOD_MAX, PERIOD_MIN, validateLoadForm } from './validation';
import type { LoadFormValues } from './validation';

const SOURCE_OPTIONS = [{ value: 'moex', label: 'Московская биржа · дневные свечи' }] as const;

interface DataLoadFormProps {
  onSubmit: (params: DataLoadParams) => void;
  initialValues?: Partial<LoadFormValues>;
  /** Блокирует форму, например пока идёт загрузка версии. */
  disabled?: boolean;
  /** Ошибка от сервера, например «тикер не найден». */
  error?: string;
  className?: string;
  /** Блок под кнопкой, например индикатор прогресса загрузки. */
  children?: ReactNode;
}

export function DataLoadForm({
  onSubmit,
  initialValues,
  disabled = false,
  error,
  className,
  children,
}: DataLoadFormProps) {
  const [values, setValues] = useState<LoadFormValues>({ ...DEFAULT_VALUES, ...initialValues });
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateLoadForm(values) : {};

  const update = <K extends keyof LoadFormValues>(key: K, value: LoadFormValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(validateLoadForm(values)).length > 0) {
      return;
    }
    onSubmit({
      source: values.source,
      instruments: parseTickers(values.instruments),
      dateFrom: values.dateFrom,
      dateTo: values.dateTo,
    });
  };

  return (
    <form className={cn(styles.form, className)} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.title}>Новая загрузка</h2>

      <RadioCardGroup
        legend="Источник"
        name="source"
        options={SOURCE_OPTIONS}
        value={values.source}
        onChange={(source) => update('source', source)}
        disabled={disabled}
      />

      <TextField
        label="Инструменты"
        hint="Тикеры через запятую. Доступны инструменты в рублях"
        placeholder="SBER, GAZP, LKOH"
        autoComplete="off"
        spellCheck={false}
        value={values.instruments}
        onChange={(event) => update('instruments', sanitizeTickersInput(event.target.value))}
        error={errors.instruments}
        disabled={disabled}
      />

      <div className={styles.period}>
        <DateInput
          label="С"
          min={PERIOD_MIN}
          max={PERIOD_MAX}
          value={values.dateFrom}
          onChange={(value) => update('dateFrom', value)}
          error={errors.dateFrom}
          disabled={disabled}
        />
        <DateInput
          label="По"
          min={PERIOD_MIN}
          max={PERIOD_MAX}
          value={values.dateTo}
          onChange={(value) => update('dateTo', value)}
          error={errors.dateTo}
          disabled={disabled}
        />
      </div>

      {error && (
        <p role="alert" className={styles.formError}>
          {error}
        </p>
      )}

      <Button type="submit" className={styles.submit} disabled={disabled}>
        Загрузить версию
      </Button>
      {children}
    </form>
  );
}
