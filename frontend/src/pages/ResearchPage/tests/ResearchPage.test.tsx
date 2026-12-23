import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { createRun, listSecurities } from '@/services/api';
import { ApiError } from '@/services/api/errors';
import { useDatasetStore } from '@/stores';

import { makeDataset, makeRun, makeRunDetail, makeSecurity } from '../../../../tests/apiFixtures';
import { ResearchPage } from '../ResearchPage';

vi.mock('@/services/api', () => ({
  listDatasets: vi.fn(),
  listSecurities: vi.fn(),
  createRun: vi.fn(),
}));

function renderResearch(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/research', state }]}>
      <Routes>
        <Route path="/research" element={<ResearchPage />} />
        <Route path={`/research/${makeRun().id}`} element={<p>Статус запуска</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ResearchPage', () => {
  beforeEach(() => {
    vi.mocked(createRun).mockReset().mockResolvedValue(makeRun());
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

  it('fits the default stress scenario to the active minute dataset', () => {
    useDatasetStore.setState({
      datasets: [
        makeDataset({ timeframe: '1', period_start: '2024-01-01', period_end: '2024-01-31' }),
      ],
    });
    renderResearch();
    expect(screen.getByLabelText('Начало')).toHaveValue('2024-01-01');
    expect(screen.getByLabelText('Окончание')).toHaveValue('2024-01-15');
  });

  it('shortens the stress scenario when switching to a shorter dataset', async () => {
    useDatasetStore.setState({
      datasets: [
        makeDataset(),
        makeDataset({ id: 'dataset-11', period_start: '2024-01-10', period_end: '2024-01-12' }),
      ],
    });
    renderResearch();
    await userEvent.selectOptions(screen.getByLabelText('Версия данных'), 'dataset-11');
    expect(screen.getByLabelText('Начало')).toHaveValue('2024-01-10');
    expect(screen.getByLabelText('Окончание')).toHaveValue('2024-01-12');
  });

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
    expect(screen.getByLabelText('Начало периода')).toHaveValue('2020-01-03');
    expect(screen.getByLabelText('Конец периода')).toHaveValue('2024-12-30');
    const instruments = screen.getByLabelText('Инструменты');
    expect(instruments).toHaveValue('GAZP');
    expect(within(passport).getByText('GAZP')).toBeInTheDocument();
    await userEvent.type(instruments, ', SBER, LKOH');
    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));
    expect(screen.getByText('Недоступны в выбранной версии: SBER, LKOH')).toBeInTheDocument();
  });

  it('groups capital and preserves the caret when deleting across a separator', async () => {
    const user = userEvent.setup();
    renderResearch();
    const capital = screen.getByLabelText<HTMLInputElement>('Начальный капитал, ₽');
    expect(capital).toHaveValue('1\u202f000\u202f000,00');
    await user.clear(capital);
    await user.paste('12 345 678.90');
    expect(capital).toHaveValue('12\u202f345\u202f678,90');
    capital.setSelectionRange(3, 3);
    await user.keyboard('{Backspace}');
    expect(capital).toHaveValue('1\u202f345\u202f678,90');
    expect(capital.selectionStart).toBe(1);
  });

  it.each([
    ['60', 'часовых баров', 'ч'],
    ['1', 'минутных баров', 'мин'],
  ])(
    'uses the selected intraday timeframe %s in the form and preview',
    async (timeframe, unit, shortUnit) => {
      useDatasetStore.setState({
        datasets: [makeDataset(), makeDataset({ id: 'dataset-11', timeframe })],
      });
      renderResearch();
      await userEvent.selectOptions(screen.getByLabelText('Версия данных'), 'dataset-11');
      expect(screen.getByLabelText(`Короткая MA, ${unit}`)).toBeInTheDocument();
      expect(screen.getByLabelText(`Задержка исполнения, ${unit}`)).toHaveAttribute(
        'title',
        'Заявки не переносятся на следующий торговый день',
      );
      expect(
        screen.getByText(timeframe === '60' ? /через час/ : /через минуту/),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Лимит ликвидности, % объёма бара')).toBeInTheDocument();
      expect(screen.getByText(`MA Crossover (20/50 ${shortUnit})`)).toBeInTheDocument();
    },
  );

  it('prevents launch when validation fails', async () => {
    renderResearch();

    const shortMa = screen.getByLabelText('Короткая MA, дней');
    await userEvent.clear(shortMa);
    await userEvent.type(shortMa, '80');
    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));

    expect(screen.getByText('Должна быть меньше длинной')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Проверьте заполнение полей');
  });

  it.each(['MA Crossover', 'Buy & Hold', 'Mean Reversion'])('launches %s by UUID', async (name) => {
    renderResearch();
    await userEvent.click(screen.getByRole('radio', { name: new RegExp(name) }));
    await userEvent.click(screen.getByRole('button', { name: /Запустить/ }));
    expect(await screen.findByText('Статус запуска')).toBeInTheDocument();
    expect(createRun).toHaveBeenCalledTimes(1);
  });

  it('blocks duplicate submissions while waiting for the server', async () => {
    vi.mocked(createRun).mockReturnValueOnce(new Promise(() => {}));
    renderResearch();
    const button = screen.getByRole('button', { name: /Запустить/ });
    await userEvent.dblClick(button);
    expect(button).toBeDisabled();
    expect(createRun).toHaveBeenCalledTimes(1);
  });

  it('disables launch without an available version', () => {
    useDatasetStore.setState({ datasets: [], selectedId: null });
    renderResearch();
    expect(screen.getByRole('button', { name: /Запустить/ })).toBeDisabled();
  });

  it('shows server field errors and allows a retry', async () => {
    vi.mocked(createRun).mockRejectedValueOnce(
      new ApiError(422, 'Ошибка параметров', [
        { loc: ['body', 'tickers', 0], msg: 'Нет данных по тикеру', type: 'value_error' },
      ]),
    );
    renderResearch();
    const button = screen.getByRole('button', { name: /Запустить/ });
    await userEvent.click(button);
    expect(await screen.findByText('Нет данных по тикеру')).toBeInTheDocument();
    await userEvent.click(button);
    expect(await screen.findByText('Статус запуска')).toBeInTheDocument();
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

  it('restores a run for repetition without launching it automatically', async () => {
    vi.mocked(listSecurities).mockResolvedValue([makeSecurity('SBER')]);
    useDatasetStore.setState({ selectedId: 'dataset-11' });
    renderResearch({ passport: makeRunDetail().passport_config, originalId: makeRun().id });

    expect(await screen.findByLabelText('Версия данных')).toHaveValue('dataset-12');
    expect(screen.getByLabelText('Seed')).toHaveValue('42');
    expect(screen.getByRole('radio', { name: /Buy & Hold/ })).toBeChecked();
    expect(createRun).not.toHaveBeenCalled();
    const button = screen.getByRole('button', { name: /Запустить/ });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(createRun).toHaveBeenCalledWith(
      expect.objectContaining({
        dataset_id: 'dataset-12',
        seed: 42,
        strategy: { name: 'buy_and_hold', allocation_pct: 100 },
      }),
    );
  });

  it('disables repetition when its source dataset is unavailable', async () => {
    useDatasetStore.setState({ datasets: [], selectedId: null });
    renderResearch({ passport: makeRunDetail().passport_config, originalId: makeRun().id });
    expect(await screen.findByRole('button', { name: /Запустить/ })).toBeDisabled();
    expect(createRun).not.toHaveBeenCalled();
  });
});
