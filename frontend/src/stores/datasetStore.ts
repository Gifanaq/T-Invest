import { create } from 'zustand';

import { listDatasets, listSecurities } from '@/services/api';
import type { DatasetResponse, SecurityResponse } from '@/types';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface DatasetState {
  datasets: DatasetResponse[];
  selectedId: string | null;
  securities: SecurityResponse[];
  status: LoadStatus;
  error: string | null;
  securitiesStatus: LoadStatus;
  securitiesError: string | null;
  loadDatasets: () => Promise<void>;
  selectDataset: (id: string) => void;
  loadSecurities: () => Promise<void>;
  reset: () => void;
}

const emptyState = {
  datasets: [] as DatasetResponse[],
  selectedId: null,
  securities: [] as SecurityResponse[],
  status: 'idle' as LoadStatus,
  error: null,
  securitiesStatus: 'idle' as LoadStatus,
  securitiesError: null,
};
let datasetRequest = 0;
let securitiesRequest = 0;
let datasetController: AbortController | null = null;
let securitiesController: AbortController | null = null;

function cancelSecurities(): void {
  securitiesRequest += 1;
  securitiesController?.abort();
  securitiesController = null;
}

export const useDatasetStore = create<DatasetState>((set, get) => ({
  ...emptyState,
  async loadDatasets() {
    if (get().status === 'loading') return;
    const request = ++datasetRequest;
    const controller = new AbortController();
    datasetController = controller;
    set({ status: 'loading', error: null });
    try {
      const datasets = await listDatasets(controller.signal);
      if (request !== datasetRequest) return;
      const currentId = get().selectedId;
      const selected =
        datasets.find((dataset) => dataset.id === currentId && dataset.status === 'ready') ??
        datasets
          .filter((dataset) => dataset.status === 'ready')
          .sort((a, b) => Date.parse(b.fetched_at) - Date.parse(a.fetched_at))[0];
      const selectedId = selected?.id ?? null;
      if (currentId !== selectedId) {
        cancelSecurities();
        set({
          datasets,
          selectedId,
          status: 'ready',
          error: null,
          securities: [],
          securitiesStatus: 'idle',
          securitiesError: null,
        });
      } else {
        set({ datasets, status: 'ready', error: null });
      }
      void get().loadSecurities();
    } catch (error) {
      if (request !== datasetRequest) return;
      set({
        status: 'error',
        error: error instanceof Error ? error.message : 'Не удалось загрузить датасеты',
      });
    } finally {
      if (datasetController === controller) datasetController = null;
    }
  },
  selectDataset(id) {
    if (
      get().status !== 'ready' ||
      !get().datasets.some((dataset) => dataset.id === id && dataset.status === 'ready')
    )
      return;
    if (get().selectedId === id) return;
    cancelSecurities();
    set({ selectedId: id, securities: [], securitiesStatus: 'idle', securitiesError: null });
    void get().loadSecurities();
  },
  async loadSecurities() {
    const { selectedId, status, datasets } = get();
    if (
      status !== 'ready' ||
      !selectedId ||
      !datasets.some((d) => d.id === selectedId && d.status === 'ready')
    )
      return;
    if (get().securitiesStatus === 'loading' || get().securitiesStatus === 'ready') return;
    const request = ++securitiesRequest;
    const id = selectedId;
    securitiesController?.abort();
    const controller = new AbortController();
    securitiesController = controller;
    set({ securitiesStatus: 'loading', securitiesError: null });
    try {
      const securities = await listSecurities(id, controller.signal);
      if (request !== securitiesRequest || get().selectedId !== id) return;
      set({ securities, securitiesStatus: 'ready', securitiesError: null });
    } catch (error) {
      if (request !== securitiesRequest || get().selectedId !== id) return;
      set({
        securitiesStatus: 'error',
        securitiesError:
          error instanceof Error ? error.message : 'Не удалось загрузить инструменты',
      });
    } finally {
      if (securitiesController === controller) securitiesController = null;
    }
  },
  reset() {
    datasetRequest++;
    datasetController?.abort();
    datasetController = null;
    cancelSecurities();
    set(emptyState);
  },
}));
