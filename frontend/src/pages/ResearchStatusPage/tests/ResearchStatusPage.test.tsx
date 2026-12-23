import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { ResultsPage } from '@/pages/ResultsPage';
import { getRunResult, getRunSummary } from '@/services/api';

import { makeRun, makeRunDetail } from '../../../../tests/apiFixtures';
import { ResearchStatusPage } from '../ResearchStatusPage';

vi.mock('@/services/api', () => ({ getRunSummary: vi.fn(), getRunResult: vi.fn() }));

const id = makeRun().id;

function openStatus(runId = id) {
  return render(
    <MemoryRouter initialEntries={[`/research/${runId}`]}>
      <Routes>
        <Route path="/research/:id" element={<ResearchStatusPage />} />
        <Route path={`/results/${id}`} element={<p>Отчёт</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ResearchStatusPage', () => {
  beforeEach(() => {
    vi.mocked(getRunSummary).mockReset();
  });

  it('reloads a direct link and opens the same run when completed', async () => {
    vi.mocked(getRunSummary)
      .mockResolvedValueOnce(makeRun({ status: 'pending', progress: 0 }))
      .mockResolvedValueOnce(makeRun());
    const page = openStatus();
    expect(await screen.findByText('Ожидает')).toBeInTheDocument();
    page.unmount();
    openStatus();
    expect(await screen.findByText('Отчёт')).toBeInTheDocument();
    expect(getRunSummary).toHaveBeenLastCalledWith(id, expect.any(AbortSignal));
  });

  it('opens the real results route after polling and stops there', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(getRunResult).mockResolvedValue(makeRunDetail());
      vi.mocked(getRunSummary)
        .mockResolvedValueOnce(makeRun({ status: 'running', progress: 35 }))
        .mockResolvedValue(makeRun({ final_equity: '1010219.26', trades_count: 3 }));
      render(
        <MemoryRouter initialEntries={[`/research/${id}`]}>
          <Routes>
            <Route path="/research/:id" element={<ResearchStatusPage />} />
            <Route path="/results/:id" element={<ResultsPage />} />
          </Routes>
        </MemoryRouter>,
      );
      await act(async () => {});
      expect(screen.getByText('35%')).toBeInTheDocument();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      expect(screen.getByRole('table', { name: 'Сделки' })).toBeInTheDocument();
      expect(getRunResult).toHaveBeenCalledWith(id, expect.any(AbortSignal));
      await vi.advanceTimersByTimeAsync(6000);
      expect(getRunSummary).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the server failure without a simulated log', async () => {
    vi.mocked(getRunSummary).mockResolvedValue(
      makeRun({ status: 'failed', progress: 30, error_message: 'Нет свечей' }),
    );
    openStatus();
    expect(await screen.findByRole('alert')).toHaveTextContent('Нет свечей');
    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(screen.queryByText(/Дата в симуляции/)).not.toBeInTheDocument();
  });

  it('retries reading the same run after a connection error', async () => {
    vi.mocked(getRunSummary)
      .mockRejectedValueOnce(new Error('Нет сети'))
      .mockResolvedValueOnce(makeRun());
    openStatus();
    await userEvent.click(await screen.findByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Отчёт')).toBeInTheDocument();
    expect(getRunSummary).toHaveBeenCalledTimes(2);
  });

  it('rejects legacy identifiers without requesting a run', () => {
    openStatus('R-0042');
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(getRunSummary).not.toHaveBeenCalled();
  });
});
