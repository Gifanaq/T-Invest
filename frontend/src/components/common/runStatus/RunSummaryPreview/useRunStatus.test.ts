import { act, renderHook } from '@testing-library/react';

import { getRunSummary } from '@/services/api';

import { makeRun } from '../../../../../tests/apiFixtures';
import { useRunStatus } from './useRunStatus';

vi.mock('@/services/api', () => ({ getRunSummary: vi.fn() }));

describe('useRunStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('requests immediately and polls pending runs every two seconds without overlap', async () => {
    let finish!: (value: ReturnType<typeof makeRun>) => void;
    vi.mocked(getRunSummary).mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useRunStatus('run-1'));
    expect(getRunSummary).toHaveBeenCalledTimes(1);
    expect(getRunSummary).toHaveBeenCalledWith('run-1', expect.any(AbortSignal));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(getRunSummary).toHaveBeenCalledTimes(1);

    await act(async () => finish(makeRun({ id: 'run-1', status: 'pending' })));
    expect(result.current.run?.status).toBe('pending');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(getRunSummary).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(getRunSummary).toHaveBeenCalledTimes(2);
  });

  it.each(['completed', 'failed'] as const)('stops polling on %s', async (status) => {
    vi.mocked(getRunSummary)
      .mockResolvedValueOnce(makeRun({ status: 'running' }))
      .mockResolvedValueOnce(makeRun({ status }));
    const { result } = renderHook(() => useRunStatus('run-1'));
    await act(async () => {});
    expect(result.current.run?.status).toBe('running');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(result.current.run?.status).toBe(status);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(getRunSummary).toHaveBeenCalledTimes(2);
  });

  it('aborts on unmount and discards results for a previous ID', async () => {
    let finish!: (value: ReturnType<typeof makeRun>) => void;
    vi.mocked(getRunSummary).mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const { result, rerender, unmount } = renderHook(({ id }) => useRunStatus(id), {
      initialProps: { id: 'run-1' },
    });
    const oldSignal = vi.mocked(getRunSummary).mock.calls[0]?.[1];
    const finishOld = finish;
    rerender({ id: 'run-2' });
    await act(async () => finishOld(makeRun({ id: 'run-1' })));
    expect(result.current.run).toBeNull();
    expect(oldSignal?.aborted).toBe(true);
    expect(getRunSummary).toHaveBeenCalledTimes(2);
    unmount();
    expect(vi.mocked(getRunSummary).mock.calls[1]?.[1]?.aborted).toBe(true);
    await act(async () => finish(makeRun({ id: 'run-2' })));
  });

  it('cancels the scheduled poll when leaving the page', async () => {
    vi.mocked(getRunSummary).mockResolvedValue(makeRun({ status: 'running' }));
    const { unmount } = renderHook(() => useRunStatus('run-1'));
    await act(async () => {});
    unmount();
    await vi.advanceTimersByTimeAsync(5000);
    expect(getRunSummary).toHaveBeenCalledTimes(1);
  });

  it('exposes an error and retry starts a fresh request', async () => {
    vi.mocked(getRunSummary)
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(makeRun({ id: 'run-1', status: 'completed' }));
    const { result } = renderHook(() => useRunStatus('run-1'));
    await act(async () => {});
    expect(result.current.error).toBe('Offline');
    await act(async () => result.current.retry());
    expect(result.current.run?.status).toBe('completed');
    expect(result.current.error).toBeNull();
    expect(getRunSummary).toHaveBeenCalledTimes(2);
  });
});
