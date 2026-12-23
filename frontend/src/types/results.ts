import type { EquityPointResponse, ReportDataResponse, RunDetailResponse } from './api';
import type { StrategyId } from './research';

export interface Trade {
  timestamp: string;
  time: string;
  ticker: string;
  side: string;
  quantity: string;
  price: string;
  amount: string;
  commission: string;
  slippage: string;
  status: string;
}

export type TradeSelection = { trade: Trade; target: 'table' | 'chart' };
export type TradeFilterValues = Record<'ticker' | 'side' | 'status', string>;

export interface Result {
  timeframe?: string;
  id: string;
  finished: string;
  title: string;
  instruments: string;
  period: string;
  initialCapital: number;
  finalCapital: number | null;
  metrics: { label: string; value: string; hint: string }[];
  passport: { label: string; value: string }[];
  columns: string[];
  trades: Trade[];
  description: string;
  equityCurve: EquityPointResponse[];
  indicators: ReportDataResponse['indicators'];
  tickers: string[];
  strategyName: StrategyId;
  raw: RunDetailResponse;
}
