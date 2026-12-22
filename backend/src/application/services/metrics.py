from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal
from itertools import pairwise
from typing import TYPE_CHECKING
from zoneinfo import ZoneInfo

from src.application.schemas.metrics import RunMetricsSchema
from src.core.exceptions import DomainError, ErrorMessage

if TYPE_CHECKING:
    from collections.abc import Sequence
    from datetime import date, datetime

    from src.application.schemas.report import EquityPointSchema, TradeLogItemSchema

MONEY_QUANTUM = Decimal("0.01")
PERCENT_QUANTUM = Decimal("0.01")
SHARPE_QUANTUM = Decimal("0.0001")
ZERO = Decimal("0")
HUNDRED = Decimal("100")
MINIMUM_CAGR_POINTS = 2
MINIMUM_DAILY_RETURNS = 2
MOSCOW = ZoneInfo("Europe/Moscow")


def _quantize(value: Decimal, quantum: Decimal) -> Decimal:
    return value.quantize(quantum, rounding=ROUND_HALF_UP)


def _cagr_pct(
    initial_capital: Decimal,
    final_equity: Decimal,
    equity_curve: Sequence[EquityPointSchema],
) -> Decimal | None:
    if len(equity_curve) < MINIMUM_CAGR_POINTS or final_equity <= ZERO:
        return None

    elapsed = equity_curve[-1].timestamp - equity_curve[0].timestamp
    elapsed_seconds = Decimal(elapsed.days * 86400 + elapsed.seconds) + Decimal(
        elapsed.microseconds
    ) / Decimal("1000000")
    days = elapsed_seconds / Decimal("86400")
    if days <= ZERO:
        return None

    ratio = final_equity / initial_capital
    exponent = Decimal("365") / days
    annualized_return = (float(ratio) ** float(exponent) - 1) * 100
    return _quantize(Decimal(str(annualized_return)), PERCENT_QUANTUM)


def _sharpe_ratio(equity_curve: Sequence[EquityPointSchema]) -> Decimal | None:
    daily_closes: dict[date, tuple[datetime, Decimal]] = {}
    for point in equity_curve:
        local_timestamp = point.timestamp.astimezone(MOSCOW)
        trading_date = local_timestamp.date()
        existing = daily_closes.get(trading_date)
        if existing is None or local_timestamp > existing[0]:
            daily_closes[trading_date] = (local_timestamp, point.equity)

    closes = [daily_closes[trading_date][1] for trading_date in sorted(daily_closes)]
    returns = [
        (current - previous) / previous
        for previous, current in pairwise(closes)
        if previous > ZERO
    ]
    if len(returns) < MINIMUM_DAILY_RETURNS:
        return None

    mean_return = sum(returns, start=ZERO) / Decimal(len(returns))
    squared_deviations = sum(
        ((value - mean_return) ** 2 for value in returns),
        start=ZERO,
    )
    sample_variance = squared_deviations / Decimal(len(returns) - 1)
    standard_deviation = sample_variance.sqrt()
    if standard_deviation == ZERO:
        return None

    sharpe = mean_return / standard_deviation * Decimal("252").sqrt()
    return _quantize(sharpe, SHARPE_QUANTUM)


def calculate_run_metrics(
    initial_capital: Decimal,
    equity_curve: Sequence[EquityPointSchema],
    trades: Sequence[TradeLogItemSchema],
    max_concentration_pct: Decimal,
    closed_trade_pnls: Sequence[Decimal],
) -> RunMetricsSchema:
    if initial_capital <= ZERO:
        raise DomainError(ErrorMessage.INITIAL_CAPITAL_NOT_POSITIVE)

    final_equity = equity_curve[-1].equity if equity_curve else initial_capital
    final_equity = _quantize(final_equity, MONEY_QUANTUM)
    total_return_pct = _quantize(
        (final_equity - initial_capital) / initial_capital * HUNDRED,
        PERCENT_QUANTUM,
    )

    peak_equity = initial_capital
    max_drawdown_pct = ZERO
    for point in equity_curve:
        peak_equity = max(peak_equity, point.equity)
        drawdown_pct = (point.equity - peak_equity) / peak_equity * HUNDRED
        max_drawdown_pct = min(max_drawdown_pct, drawdown_pct)

    turnover = sum(
        (trade.executed_qty * trade.execution_price for trade in trades),
        start=ZERO,
    )
    total_costs = sum(
        (trade.commission + trade.slippage_cost for trade in trades),
        start=ZERO,
    )
    win_rate_pct = (
        _quantize(
            Decimal(sum(pnl > ZERO for pnl in closed_trade_pnls))
            / Decimal(len(closed_trade_pnls))
            * HUNDRED,
            PERCENT_QUANTUM,
        )
        if closed_trade_pnls
        else None
    )

    return RunMetricsSchema(
        final_equity=final_equity,
        total_return_pct=total_return_pct,
        max_drawdown_pct=_quantize(max_drawdown_pct, PERCENT_QUANTUM),
        turnover=_quantize(turnover, MONEY_QUANTUM),
        max_concentration_pct=_quantize(max_concentration_pct, PERCENT_QUANTUM),
        total_costs=_quantize(total_costs, MONEY_QUANTUM),
        cagr_pct=_cagr_pct(initial_capital, final_equity, equity_curve),
        sharpe_ratio=_sharpe_ratio(equity_curve),
        win_rate_pct=win_rate_pct,
        trades_count=len(trades),
    )
