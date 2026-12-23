import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { FieldGrid } from '@/components/ui/FieldGrid';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import type { DataVersion, LoadStatus, SimulationPassportResponse } from '@/types';
import { sanitizeTickersInput } from '@/utils/forms/input';

import type { ResearchSectionProps } from './ResearchSectionProps';
import styles from './ResearchSections.module.css';

interface DataSectionProps extends ResearchSectionProps {
  dataset: {
    status: LoadStatus;
    error: string | null;
    loadDatasets: () => Promise<void>;
    versions: DataVersion[];
    selectedVersion?: DataVersion;
    securitiesStatus: LoadStatus;
    availableTickers: string[];
    securitiesError: string | null;
    loadSecurities: () => Promise<void>;
    changeDataset: (id: string) => void;
    periodMin: string;
    periodMax: string;
    passport?: SimulationPassportResponse;
    missingSource: boolean;
    ready: boolean;
  };
}

export function DataSection({ dataset, values, errors, updateField }: DataSectionProps) {
  const {
    status,
    error,
    loadDatasets,
    versions,
    selectedVersion,
    securitiesStatus,
    availableTickers,
    securitiesError,
    loadSecurities,
    changeDataset,
    periodMin,
    periodMax,
    passport,
    missingSource,
    ready,
  } = dataset;
  return (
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
      <FieldGrid className={styles.gridTwo}>
        <div className={styles.fieldGroup}>
          <label htmlFor="data-version-select" className={styles.fieldLabel}>
            Версия данных
          </label>
          <Select
            id="data-version-select"
            className={styles.select}
            value={passport?.dataset_id ?? values.dataVersionId}
            disabled={!!passport || status !== 'ready' || versions.length === 0}
            onChange={(event) => changeDataset(event.target.value)}
          >
            {missingSource && (
              <option value={passport?.dataset_id}>{passport?.dataset_version}</option>
            )}
            {!selectedVersion && !missingSource && <option value="">Нет готовых версий</option>}
            {versions.map((version) => (
              <option key={version.id} value={version.id}>
                {version.name}
              </option>
            ))}
          </Select>
          {errors.dataVersionId && <p className={styles.fieldError}>{errors.dataVersionId}</p>}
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
          onChange={(event) => updateField('instruments', sanitizeTickersInput(event.target.value))}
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
      </FieldGrid>
      {securitiesStatus === 'error' && (
        <div role="alert" className={styles.fieldGroup}>
          <p className={styles.fieldError}>{securitiesError}</p>
          <Button variant="secondary" onClick={() => void loadSecurities()}>
            Повторить загрузку инструментов
          </Button>
        </div>
      )}
    </Card>
  );
}
