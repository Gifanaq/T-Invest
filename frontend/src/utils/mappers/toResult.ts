import { getStrategyLabel } from '@/config/strategies';
import type { Result, RunDetailResponse } from '@/types';

import { formatLoadedAt, formatResearchPeriod, percentFromFraction } from '../format';

const decimal = (value: string | number) => String(value).replace('.', ',');
const tradePrice = (value: string) => {
  const [whole, fraction = ''] = value.split('.');
  return whole + ',' + fraction.replace(/0+$/, '').padEnd(2, '0');
};
const metricLabels = [
  ['total_return_pct', 'Доходность', '%', 'с учётом издержек'],
  ['max_drawdown_pct', 'Макс. просадка', '%', 'от пика до дна'],
  ['turnover', 'Оборот', ' ₽', 'покупки + продажи'],
  ['max_concentration_pct', 'Концентрация', '%', 'макс. доля одного актива'],
  ['total_costs', 'Издержки', ' ₽', 'комиссия + проскальзывание'],
  ['win_rate_pct', 'Прибыльных сделок', '%', 'среди закрытых сделок'],
  ['trades_count', 'Сделок', ''],
  ['cagr_pct', 'CAGR', '%'],
  ['sharpe_ratio', 'Коэффициент Шарпа', ''],
] as const;

const multiplyDecimals = (left: string, right: string) => {
  const [leftWhole, leftFraction = ''] = left.split('.');
  const [rightWhole, rightFraction = ''] = right.split('.');
  const scale = leftFraction.length + rightFraction.length;
  const product = (BigInt(leftWhole + leftFraction) * BigInt(rightWhole + rightFraction))
    .toString()
    .padStart(scale + 1, '0');
  return scale ? `${product.slice(0, -scale)}.${product.slice(-scale)}` : product;
};

export function toResult(
  run: RunDetailResponse,
  datasetName?: string,
  timeframe?: string,
): Result | null {
  if (!run.report_data) return null;
  const config = run.passport_config;
  const strategy = config.strategy;
  const unit = timeframe === '60' ? 'ч' : timeframe === '1' ? 'мин' : 'дн.';
  const intraday = timeframe === '60' || timeframe === '1';
  const costs = config.execution_costs;
  const stress = config.stress_scenario;
  const label = getStrategyLabel(strategy.name);
  const title =
    strategy.name === 'buy_and_hold'
      ? label
      : strategy.name === 'ma_crossover'
        ? `${label} ${strategy.fast_window}/${strategy.slow_window}${intraday ? ' ' + unit : ''}`
        : `${label} ${strategy.window} ${unit} · ${decimal(strategy.z_score_threshold)}σ`;
  const period = formatResearchPeriod(config.period_start, config.period_end);
  const trades = run.report_data.trades.map((trade) => ({
    timestamp: trade.timestamp,
    time: formatLoadedAt(trade.timestamp),
    ticker: trade.ticker,
    side: trade.side === 'buy' ? 'Покупка' : 'Продажа',
    quantity: decimal(trade.executed_qty) + '/' + decimal(trade.requested_qty),
    price: tradePrice(trade.execution_price),
    amount: decimal(
      multiplyDecimals(trade.executed_qty, trade.execution_price).replace(/(\.\d{2})0+$/, '$1'),
    ),
    commission: decimal(trade.commission),
    slippage: decimal(trade.slippage_cost),
    status:
      Number(trade.executed_qty) === 0
        ? 'Отклонена'
        : Number(trade.executed_qty) < Number(trade.requested_qty)
          ? 'Частично'
          : 'Исполнена',
  }));
  const metrics = metricLabels.map(([key, label, unit, hint = '']) => ({
    label,
    value: run[key] === null ? '—' : decimal(run[key]) + unit,
    hint,
  }));
  return {
    id: run.id,
    timeframe,
    finished: run.finished_at ? formatLoadedAt(run.finished_at) + ' МСК' : '—',
    title,
    instruments: run.tickers.join(', '),
    period,
    initialCapital: Number(config.initial_capital),
    finalCapital: run.final_equity == null ? null : Number(run.final_equity),
    metrics,
    passport: [
      { label: 'Стратегия', value: title },
      ...(strategy.name === 'buy_and_hold'
        ? [{ label: 'Доля капитала', value: decimal(strategy.allocation_pct) + '%' }]
        : []),
      { label: 'Версия данных', value: datasetName || config.dataset_version },
      ...(timeframe
        ? [{ label: 'Свечи', value: timeframe === '24' ? '1 день' : '1 ' + unit }]
        : []),
      { label: 'Тикеры', value: config.tickers.join(', ') },
      { label: 'Период', value: period },
      { label: 'Капитал', value: decimal(config.initial_capital) + ' ₽' },
      { label: 'Комиссия', value: decimal(costs.commission_pct) + '%' },
      { label: 'Проскальзывание', value: decimal(costs.slippage_pct) + '%' },
      { label: 'Задержка, баров', value: String(costs.execution_delay_bars) },
      { label: 'Лимит объёма', value: percentFromFraction(costs.max_volume_share) + '%' },
      {
        label: 'Стресс',
        value: stress
          ? (stress.type === 'liquidity_drop' ? 'Ликвидность' : 'Волатильность') +
            ' ×' +
            decimal(stress.multiplier)
          : 'Выключен',
      },
      ...(stress
        ? [
            {
              label: 'Период стресса',
              value: formatResearchPeriod(stress.start_date, stress.end_date),
            },
          ]
        : []),
      { label: 'Бенчмарк', value: config.benchmark_ticker },
      { label: 'Seed', value: String(config.seed) },
      { label: 'Версия кода', value: config.code_version },
    ],
    columns: [
      'Дата МСК',
      'Тикер',
      'Сторона',
      'Исп./заявка',
      'Цена',
      'Сумма ₽',
      'Комиссия ₽',
      'Проск. ₽',
      'Статус',
    ],
    trades,
    description: title,
    equityCurve: run.report_data.equity_curve,
    indicators: run.report_data.indicators,
    tickers: run.tickers,
    strategyName: config.strategy.name,
    raw: run,
  };
}
