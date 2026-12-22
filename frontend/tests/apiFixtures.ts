import type { DatasetResponse, RunSummaryResponse, SecurityResponse } from '@/types';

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
