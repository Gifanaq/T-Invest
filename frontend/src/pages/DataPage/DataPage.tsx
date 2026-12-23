import { DataLoadForm } from '@/components/common/data/DataLoadForm';
import { DataVersionsTable } from '@/components/common/data/DataVersionsTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useDatasetStore } from '@/stores';
import { toDataVersion } from '@/utils/mappers';

import styles from './DataPage.module.css';

export function DataPage() {
  const { datasets, selectedId, status, error, loadDatasets, selectDataset } = useDatasetStore();
  const versions = datasets.map((dataset) => toDataVersion(dataset, selectedId));

  return (
    <section>
      <header className={styles.header}>
        <h1 className={styles.title}>Данные</h1>
        <p className={styles.subtitle}>
          Каждая загрузка сохраняется отдельной версией — любой расчёт можно повторить на тех же
          данных
        </p>
      </header>

      <div className={styles.layout}>
        <DataLoadForm onSubmit={() => {}} disabled>
          <p className={styles.notice}>
            Загрузка новых версий из интерфейса пока недоступна. Версии подготавливаются на сервере.
          </p>
        </DataLoadForm>
        {status === 'idle' || status === 'loading' ? (
          <Card className={styles.stateCard}>
            <p role="status">Загрузка списка версий...</p>
          </Card>
        ) : status === 'error' ? (
          <Card className={styles.stateCard}>
            <p role="alert" className={styles.error}>
              {error}
            </p>
            <Button variant="secondary" onClick={() => void loadDatasets()}>
              Повторить
            </Button>
          </Card>
        ) : (
          <div className={styles.versions}>
            <DataVersionsTable versions={versions} onSelect={selectDataset} />
            <Button variant="secondary" onClick={() => void loadDatasets()}>
              Обновить список
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
