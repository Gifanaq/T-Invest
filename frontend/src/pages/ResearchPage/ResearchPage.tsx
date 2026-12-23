import { PassportPreview } from '@/components/common/research/PassportPreview';
import { CapitalSection } from '@/components/common/research/sections/CapitalSection';
import { DataSection } from '@/components/common/research/sections/DataSection';
import sections from '@/components/common/research/sections/ResearchSections.module.css';
import { StressSection } from '@/components/common/research/sections/StressSection';
import { StrategyParams } from '@/components/common/research/StrategyParams';
import { StrategySelector } from '@/components/common/research/StrategySelector';
import { Card } from '@/components/ui/Card';
import { STRATEGY_OPTIONS } from '@/config/strategies';

import { useResearchForm } from './hooks/useResearchForm';
import styles from './ResearchPage.module.css';

export function ResearchPage() {
  const { handleSubmit, sending, timeframe, passportFields, formError, fields, dataset } =
    useResearchForm();
  const { values, updateField, errors } = fields;
  const { passport, missingSource, ready, periodMin, periodMax } = dataset;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{passport ? 'Повтор по паспорту' : 'Новое исследование'}</h1>
        {missingSource && (
          <p role="alert" className={sections.fieldError}>
            Исходная версия {passport?.dataset_version} недоступна. Повтор невозможен.
          </p>
        )}
        <p className={styles.subtitle}>
          Все параметры попадут в паспорт запуска — повтор с ним даст идентичный результат
        </p>
      </header>

      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <fieldset className={styles.sections} disabled={sending}>
          <Card as="section" heading="01 Стратегия" className={sections.sectionCard}>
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

          <DataSection {...fields} dataset={dataset} />
          <CapitalSection {...fields} timeframe={timeframe} />
          <StressSection {...fields} periodMin={periodMin} periodMax={periodMax} />
        </fieldset>

        <PassportPreview
          className={styles.sidebar}
          fields={passportFields}
          seed={values.seed}
          seedError={errors.seed}
          onSeedChange={(seed) => updateField('seed', seed)}
          formError={formError}
          disabled={!ready || sending}
        />
      </form>
    </section>
  );
}
