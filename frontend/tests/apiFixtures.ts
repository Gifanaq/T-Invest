import type {
  DatasetResponse,
  RunDetailResponse,
  RunSummaryResponse,
  SecurityResponse,
} from '@/types';

export function makeDataset(overrides: Partial<DatasetResponse> = {}): DatasetResponse {
  return {
    id: 'dataset-12',
    name: 'moex-v12',
    version: 'moex-v12',
    source: 'moex_iss',
    timeframe: '24',
    period_start: '2020-01-03T00:00:00Z',
    period_end: '2024-12-30T23:59:59Z',
    fetched_at: '2026-10-14T09:12:00Z',
    created_at: '2026-10-14T09:12:00Z',
    securities_count: 3,
    rows_count: 3000,
    checksum: null,
    status: 'ready',
    error_message: null,
    securities: [],
    ...overrides,
  };
}

export function makeSecurity(ticker = 'SBER', datasetId = 'dataset-12'): SecurityResponse {
  return {
    id: `${datasetId}-${ticker}`,
    dataset_id: datasetId,
    ticker,
    shortname: ticker,
    board_id: 'TQBR',
    instrument_type: 'share',
    currency: 'RUB',
    lot_size: 1,
    min_step: '0.01',
    decimals: 2,
    is_tradable: true,
    rows_count: 1000,
    csv_filename: `${ticker}.csv`,
    created_at: '2026-10-14T09:12:00Z',
  };
}

export function makeRun(overrides: Partial<RunSummaryResponse> = {}): RunSummaryResponse {
  return {
    id: '12345678-1234-1234-1234-123456789012',
    dataset_id: 'dataset-12',
    dataset_version: 'moex-v12',
    status: 'completed',
    progress: 100,
    error_code: null,
    error_message: null,
    strategy_name: 'buy_and_hold',
    tickers: ['SBER'],
    benchmark_ticker: 'IMOEX',
    period_start: '2021-01-04T00:00:00Z',
    period_end: '2023-12-29T23:59:59Z',
    initial_capital: '1000000.00',
    seed: 42,
    code_version: 'test',
    created_at: '2026-10-14T09:12:00Z',
    started_at: '2026-10-14T09:12:00Z',
    finished_at: '2026-10-14T09:13:00Z',
    total_return_pct: '12.47',
    max_drawdown_pct: null,
    turnover: null,
    max_concentration_pct: null,
    total_costs: null,
    final_equity: null,
    cagr_pct: null,
    sharpe_ratio: null,
    win_rate_pct: null,
    trades_count: null,
    ...overrides,
  };
}

export function makeRunDetail(overrides: Partial<RunDetailResponse> = {}): RunDetailResponse {
  const run = makeRun();
  const timestamp = '2021-01-04T20:59:59Z';
  return {
    ...run,
    final_equity: '1124700.00',
    passport_config: {
      dataset_id: run.dataset_id,
      dataset_version: run.dataset_version,
      tickers: run.tickers,
      benchmark_ticker: run.benchmark_ticker,
      period_start: '2021-01-04',
      period_end: '2023-12-29',
      initial_capital: run.initial_capital,
      seed: run.seed,
      code_version: run.code_version,
      strategy: { name: 'buy_and_hold', allocation_pct: '100' },
      execution_costs: {
        commission_pct: '0.05',
        slippage_pct: '0.1',
        max_volume_share: '0.1',
        execution_delay_bars: 0,
      },
      stress_scenario: null,
    },
    report_data: {
      equity_curve: [
        {
          timestamp,
          equity: '998470.48',
          benchmark_equity: '1000000',
          cash: '5327.38',
          drawdown_pct: '-0.15',
        },
        {
          timestamp: run.period_end,
          equity: '1124700',
          benchmark_equity: '1090000',
          cash: '5327.38',
          drawdown_pct: '0',
        },
      ],
      trades: [
        {
          ticker: 'SBER',
          side: 'buy',
          timestamp,
          executed_qty: '1224',
          requested_qty: '1224',
          execution_price: '272.2800',
          target_price: '272.0000',
          commission: '166.64',
          slippage_cost: '342.72',
          total_cost: '509.36',
          cash_after: '666562.64',
          position_after: '1224',
          avg_entry_price_after: '272.2800',
        },
      ],
      indicators: {
        SBER: [
          { timestamp, close: '272' },
          { timestamp: run.period_end, close: '307' },
        ],
      },
    },
    ...overrides,
  };
}
