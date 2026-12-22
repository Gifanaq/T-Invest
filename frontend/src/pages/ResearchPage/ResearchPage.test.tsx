import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { ResearchStatusPage } from '@/pages/ResearchStatusPage';
import { listSecurities } from '@/services/api';
import { useDatasetStore } from '@/stores';
import { makeDataset, makeSecurity } from '../../../tests/apiFixtures';

import { ResearchPage } from './ResearchPage';

vi.mock('@/services/api', () => ({
  listDatasets: vi.fn(),
  listSecurities: vi.fn(),
  getRunSummary: vi.fn(),
}));

function renderResearch() {
  return render(
    <MemoryRouter initialEntries={['/research']}>
      <Routes>
        <Route path="/research" element={<ResearchPage />} />
        <Route path="/research/:id" element={<ResearchStatusPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ResearchPage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    useDatasetStore.getState().reset();
    useDatasetStore.setState({
      status: 'ready',
      selectedId: 'dataset-12',
      datasets: [
        makeDataset(),
        makeDataset({ id: 'dataset-11', name: 'moex-v11', version: 'moex-v11' }),
      ],
      securitiesStatus: 'ready',
      securities: ['SBER', 'GAZP', 'LKOH'].map((ticker) => makeSecurity(ticker)),
    });
    vi.mocked(listSecurities).mockResolvedValue([makeSecurity('GAZP', 'dataset-11')]);
  });

  afterEach(() => useDatasetStore.getState().reset());

  it('updates passport live when strategy or data version changes', async () => {
    renderResearch();

    const passport = screen.getByRole('complementary', { name: 'Паспорт запуска' });
    expect(within(passport).getByText('MA Crossover (20/50)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /Buy & Hold/ }));
    expect(within(passport).getByText('Buy & Hold')).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Версия данных'), 'dataset-11');
    expect(within(passport).getByText('moex-v11')).toBeInTheDocument();
    expect(useDatasetStore.getState().selectedId).toBe('dataset-11');
    expect(await screen.findByText('Доступны: GAZP')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));
    expect(screen.getByText('Недоступны в выбранной версии: SBER, LKOH')).toBeInTheDocument();
  });

  it('prevents launch when validation fails', async () => {
    renderResearch();

    const shortMa = screen.getByLabelText('Короткая MA, дней');
    await userEvent.clear(shortMa);
    await userEvent.type(shortMa, '80');
    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));

    expect(screen.getByText('Должна быть меньше длинной')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Проверьте заполнение полей');
  });

  it('launches a valid run and navigates to the status page', async () => {
    renderResearch();

    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));

    expect(await screen.findByText('R-0043')).toBeInTheDocument();
    expect(screen.getByText('MA Crossover 20/50')).toBeInTheDocument();
    expect(screen.getByText('Выполняется')).toBeInTheDocument();
  });

  it('sanitizes tickers to uppercase letters and digits, and capital to digits and a single comma', async () => {
    renderResearch();

    const tickers = screen.getByLabelText('Инструменты');
    await userEvent.clear(tickers);
    await userEvent.type(tickers, 'sber123!, gazp9');
    expect(tickers).toHaveValue('SBER123, GAZP9');

    const capital = screen.getByLabelText('Начальный капитал, ₽');
    await userEvent.clear(capital);
    await userEvent.type(capital, '500abc,25,99');
    expect(capital).toHaveValue('500,25');
  });
});
