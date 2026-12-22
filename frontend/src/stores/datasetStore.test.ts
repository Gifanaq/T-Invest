import { listDatasets, listSecurities } from '@/services/api';
import type { SecurityResponse } from '@/types';
import { makeDataset, makeSecurity } from '../../tests/apiFixtures';

import { useDatasetStore } from './datasetStore';

vi.mock('@/services/api', () => ({ listDatasets: vi.fn(), listSecurities: vi.fn() }));

describe('dataset store', () => {
  beforeEach(() => {
    useDatasetStore.getState().reset();
    vi.resetAllMocks();
  });

  afterEach(() => useDatasetStore.getState().reset());

  it('selects the most recent ready dataset and loads its securities', async () => {
    vi.mocked(listDatasets).mockResolvedValue([
      makeDataset({ id: 'failed', status: 'failed', fetched_at: '2026-11-15T00:00:00Z' }),
      makeDataset({ id: 'old', fetched_at: '2026-09-11T00:00:00Z' }),
      makeDataset(),
    ]);
    vi.mocked(listSecurities).mockResolvedValue([makeSecurity()]);
    await useDatasetStore.getState().loadDatasets();
    await vi.waitFor(() => expect(useDatasetStore.getState().securitiesStatus).toBe('ready'));
    expect(useDatasetStore.getState().selectedId).toBe('dataset-12');
    expect(listSecurities).toHaveBeenCalledWith('dataset-12', expect.any(AbortSignal));
    useDatasetStore.getState().selectDataset('failed');
    expect(useDatasetStore.getState().selectedId).toBe('dataset-12');
  });

  it('ignores a slow securities response after the selection changes', async () => {
    const old = makeDataset();
    const next = makeDataset({ id: 'new', name: 'new-version' });
    vi.mocked(listDatasets).mockResolvedValue([old, next]);
    let resolveOld: ((value: SecurityResponse[]) => void) | undefined;
    vi.mocked(listSecurities).mockImplementation((id) =>
      id === old.id
        ? new Promise((resolve) => {
            resolveOld = resolve;
          })
        : Promise.resolve([makeSecurity('GAZP', next.id)]),
    );
    await useDatasetStore.getState().loadDatasets();
    useDatasetStore.getState().selectDataset(next.id);
    await vi.waitFor(() => expect(useDatasetStore.getState().securitiesStatus).toBe('ready'));
    resolveOld?.([makeSecurity()]);
    await Promise.resolve();
    expect(useDatasetStore.getState().securities.map((item) => item.ticker)).toEqual(['GAZP']);
  });

  it('clears stale instruments when refreshed datasets omit the selected version', async () => {
    vi.mocked(listDatasets).mockResolvedValueOnce([makeDataset()]);
    vi.mocked(listSecurities).mockResolvedValueOnce([makeSecurity()]);
    await useDatasetStore.getState().loadDatasets();
    await vi.waitFor(() => expect(useDatasetStore.getState().securitiesStatus).toBe('ready'));
    vi.mocked(listDatasets).mockResolvedValueOnce([makeDataset({ id: 'other' })]);
    vi.mocked(listSecurities).mockResolvedValueOnce([makeSecurity('LKOH', 'other')]);
    await useDatasetStore.getState().loadDatasets();
    await vi.waitFor(() => expect(useDatasetStore.getState().securitiesStatus).toBe('ready'));
    expect(useDatasetStore.getState().selectedId).toBe('other');
    expect(useDatasetStore.getState().securities[0]?.ticker).toBe('LKOH');
  });

  it('keeps the explicit selection when refreshing and clears state on logout', async () => {
    const datasets = [makeDataset(), makeDataset({ id: 'other' })];
    vi.mocked(listDatasets).mockResolvedValue(datasets);
    vi.mocked(listSecurities).mockResolvedValue([makeSecurity()]);
    await useDatasetStore.getState().loadDatasets();
    useDatasetStore.getState().selectDataset('other');
    await useDatasetStore.getState().loadDatasets();
    expect(useDatasetStore.getState().selectedId).toBe('other');
    useDatasetStore.getState().reset();
    expect(useDatasetStore.getState()).toMatchObject({
      status: 'idle',
      selectedId: null,
      datasets: [],
      securities: [],
    });
  });

  it('does not repopulate state after reset with a late dataset response', async () => {
    let resolve: ((value: ReturnType<typeof makeDataset>[]) => void) | undefined;
    vi.mocked(listDatasets).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const loading = useDatasetStore.getState().loadDatasets();
    useDatasetStore.getState().reset();
    resolve?.([makeDataset()]);
    await loading;
    expect(useDatasetStore.getState().status).toBe('idle');
    expect(useDatasetStore.getState().datasets).toEqual([]);
    expect(listSecurities).not.toHaveBeenCalled();
  });
});
