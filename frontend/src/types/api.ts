// Pydantic serializes Decimal response values as JSON strings.
export type ApiDecimal = string;
export type DecimalInput = string | number;

export interface CredentialsRequest {
  login: string;
  password: string;
}

export interface UserResponse {
  user_id: string;
  login: string;
}

export interface AuthResponse extends UserResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface SecurityResponse {
  id: string;
  dataset_id: string;
  ticker: string;
  shortname: string;
  board_id: string;
  instrument_type: 'share' | 'index';
  currency: string;
  lot_size: number;
  min_step: ApiDecimal;
  decimals: number;
  is_tradable: boolean;
  rows_count: number;
  csv_filename: string;
  created_at: string;
}

export interface DatasetResponse {
  id: string;
  version: string;
  name: string;
  source: 'moex_iss' | 'synthetic';
  timeframe: string;
  period_start: string;
  period_end: string;
  fetched_at: string;
  securities_count: number;
  rows_count: number;
  checksum: string | null;
  status: 'downloading' | 'ready' | 'failed';
  error_message: string | null;
  created_at: string;
  securities: SecurityResponse[];
}

type StrategyConfig<Decimal> =
  | { name: 'buy_and_hold'; allocation_pct: Decimal }
  | { name: 'ma_crossover'; fast_window: number; slow_window: number }
  | { name: 'mean_reversion'; window: number; z_score_threshold: Decimal };

interface ExecutionCostsConfig<Decimal> {
  commission_pct: Decimal;
  execution_delay_bars: number;
  slippage_pct: Decimal;
  max_volume_share: Decimal;
}

interface StressScenarioConfig<Decimal> {
  type: 'volatility_spike' | 'liquidity_drop';
  start_date: string;
  end_date: string;
  multiplier: Decimal;
}

interface RunConfig<Decimal> {
  dataset_id: string;
  tickers: string[];
  period_start: string;
  period_end: string;
  initial_capital: Decimal;
  strategy: StrategyConfig<Decimal>;
  execution_costs: ExecutionCostsConfig<Decimal>;
  stress_scenario: StressScenarioConfig<Decimal> | null;
  seed: number;
}

export type BacktestRunRequest = RunConfig<DecimalInput>;

export interface SimulationPassportResponse extends RunConfig<ApiDecimal> {
  dataset_version: string;
  benchmark_ticker: string;
  code_version: string;
}

export type ApiRunStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface RunCreatedResponse {
  id: string;
  status: ApiRunStatus;
  created_at: string;
}

export interface RunSummaryResponse extends RunCreatedResponse {
  dataset_id: string;
  dataset_version: string;
  progress: number;
  error_code: string | null;
  error_message: string | null;
  strategy_name: StrategyConfig<ApiDecimal>['name'];
  tickers: string[];
  benchmark_ticker: string;
  period_start: string;
  period_end: string;
  initial_capital: ApiDecimal;
  seed: number;
  code_version: string;
  started_at: string | null;
  finished_at: string | null;
  total_return_pct: ApiDecimal | null;
  max_drawdown_pct: ApiDecimal | null;
  turnover: ApiDecimal | null;
  max_concentration_pct: ApiDecimal | null;
  total_costs: ApiDecimal | null;
  final_equity: ApiDecimal | null;
  cagr_pct: ApiDecimal | null;
  sharpe_ratio: ApiDecimal | null;
  win_rate_pct: ApiDecimal | null;
  trades_count: number | null;
}

export interface EquityPointResponse {
  timestamp: string;
  equity: ApiDecimal;
  cash: ApiDecimal;
  benchmark_equity: ApiDecimal;
  drawdown_pct: ApiDecimal;
}

export interface TradeResponse {
  timestamp: string;
  ticker: string;
  side: 'buy' | 'sell';
  requested_qty: ApiDecimal;
  executed_qty: ApiDecimal;
  target_price: ApiDecimal;
  execution_price: ApiDecimal;
  commission: ApiDecimal;
  slippage_cost: ApiDecimal;
  total_cost: ApiDecimal;
  cash_after: ApiDecimal;
  position_after: ApiDecimal;
  avg_entry_price_after: ApiDecimal;
}

export interface ReportDataResponse {
  equity_curve: EquityPointResponse[];
  trades: TradeResponse[];
  indicators: Record<string, Record<string, unknown>[]>;
}

export interface RunDetailResponse extends RunSummaryResponse {
  passport_config: SimulationPassportResponse;
  report_data: ReportDataResponse | null;
}
