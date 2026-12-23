import { Card } from '@/components/ui/Card';
import { FieldGrid } from '@/components/ui/FieldGrid';
import { GroupedNumberField } from '@/components/ui/GroupedNumberField';
import { TextField } from '@/components/ui/TextField';
import { sanitizeDecimalInput } from '@/utils/forms/input';

import type { ResearchSectionProps } from '../ResearchSectionProps';
import styles from '../ResearchSections.module.css';
import local from './CapitalSection.module.css';

export function CapitalSection({
  values,
  errors,
  updateField,
  timeframe,
}: ResearchSectionProps & { timeframe?: string }) {
  const intraday = timeframe === '60' || timeframe === '1';
  const barUnit = timeframe === '60' ? 'часовых баров' : 'минутных баров';
  const expiryHint = 'Заявки не переносятся на следующий торговый день';
  return (
    <Card as="section" heading="03 Капитал и издержки" className={styles.sectionCard}>
      <FieldGrid className={styles.gridThree}>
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
          label={intraday ? `Задержка исполнения, ${barUnit}` : 'Задержка исполнения, торг. дней'}
          maxDigits={16}
          title={intraday ? expiryHint : undefined}
          hint={
            intraday
              ? `0\u202f-\u202fбез задержки, 1\u202f-\u202fчерез ${timeframe === '60' ? 'час' : 'минуту'}`
              : expiryHint
          }
          value={values.executionDelayBars}
          onChange={(value) => updateField('executionDelayBars', value)}
          error={errors.executionDelayBars}
        />
        <TextField
          label={intraday ? 'Лимит ликвидности, % объёма бара' : 'Лимит ликвидности, % дн. объёма'}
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
      </FieldGrid>

      <div className={local.noteBox}>
        <p className={local.noteText}>
          Сверх лимита заявка исполняется частично, остаток аннулируется в конце торгового дня.
          Шорты и плечо недоступны.
        </p>
      </div>
    </Card>
  );
}
