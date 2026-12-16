export interface Trade {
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
  id: string;
  finished: string;
  title: string;
  instruments: string;
  period: string;
  initialCapital: number;
  finalCapital: number;
  metrics: { label: string; value: string; hint: string }[];
  passport: { label: string; value: string }[];
  columns: string[];
  trades: Trade[];
  tradeNote?: string;
  description: string;
  // Coordinates from the demo charts use a 1000-unit time axis.
  curve: string;
  xLabels: string[];
  yLabels: string[];
  baseline: number;
  drawdown: number[];
  lines: string[];
  band: string;
  legend: string[];
  markers: { x: number; y: number; buy: boolean }[];
}
