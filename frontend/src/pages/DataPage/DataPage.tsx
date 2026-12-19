import { useState } from 'react';

import { DataLoadForm } from '@/components/common/DataLoadForm';
import { DataLoadProgress } from '@/components/common/DataLoadProgress';
import { DataVersionsTable } from '@/components/common/DataVersionsTable';
import type { DataLoadParams, DataVersion } from '@/types';

import styles from './DataPage.module.css';
import { mockDataLoad, mockDataVersions } from '@/mocks';

export function DataPage() {
  const [versions, setVersions] = useState<DataVersion[]>(mockDataVersions);

  const handleLoad = (params: DataLoadParams) => {
    // TODO(API): запустить загрузку версии, затем показывать прогресс из ответа или опроса.
    console.log('load data version', params);
  };

  const handleSelect = (versionId: string) => {
    // TODO(API): сделать версию активной на бэкенде и обновить список.
    setVersions((current) =>
      current.map((version) => ({ ...version, isActive: version.id === versionId })),
    );
  };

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
        <DataLoadForm onSubmit={handleLoad}>
          <DataLoadProgress {...mockDataLoad} />
        </DataLoadForm>
        <DataVersionsTable versions={versions} onSelect={handleSelect} />
      </div>
    </section>
  );
}
