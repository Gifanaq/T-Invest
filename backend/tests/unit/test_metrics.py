from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.schemas.report import EquityPointSchema, TradeLogItemSchema
from src.application.services.metrics import calculate_run_metrics
from src.core.exceptions import DomainError


def _equity_point(timestamp: datetime, equity: str) -> EquityPointSchema:
    value = Decimal(equity)
    return EquityPointSchema(
        timestamp=timestamp,
        equity=value,
        cash=value,
        benchmark_equity=value,
        drawdown_pct=Decimal("0"),
    )


def _trade(
    *,
    executed_qty: str = "1",
    execution_price: str = "1",
    commission: str = "0",
    slippage_cost: str = "0",
) -> TradeLogItemSchema:
    return TradeLogItemSchema(
        timestamp=datetime(2026, 3, 10, tzinfo=UTC),
        ticker="SBER",
        side="buy",
        requested_qty=Decimal(executed_qty),
        executed_qty=Decimal(executed_qty),
        target_price=Decimal(execution_price),
        execution_price=Decimal(execution_price),
        commission=Decimal(commission),
        slippage_cost=Decimal(slippage_cost),
        total_cost=Decimal(commission) + Decimal(slippage_cost),
        cash_after=Decimal("0"),
        position_after=Decimal(executed_qty),
        avg_entry_price_after=Decimal(execution_price),
    )


def test_empty_equity_curve_and_trades_return_empty_metrics() -> None:
    metrics = calculate_run_metrics(
        Decimal("1000"),
        [],
        [],
        Decimal("0"),
        [],
    )

    assert metrics.final_equity == Decimal("1000.00")
    assert metrics.total_return_pct == Decimal("0.00")
    assert metrics.max_drawdown_pct == Decimal("0.00")
    assert metrics.turnover == Decimal("0.00")
    assert metrics.total_costs == Decimal("0.00")
    assert metrics.trades_count == 0
    assert metrics.cagr_pct is None
    assert metrics.sharpe_ratio is None
    assert metrics.win_rate_pct is None


def test_calculates_required_metrics_to_cents_and_percentage_hundredths() -> None:
    metrics = calculate_run_metrics(
        Decimal("1000"),
        [
            _equity_point(datetime(2026, 3, 10, tzinfo=UTC), "1000"),
            _equity_point(datetime(2026, 3, 11, tzinfo=UTC), "1100"),
            _equity_point(datetime(2026, 3, 12, tzinfo=UTC), "1030"),
            _equity_point(datetime(2026, 3, 13, tzinfo=UTC), "1200"),
        ],
        [
            _trade(
                executed_qty="2",
                execution_price="10",
                commission="0.10",
                slippage_cost="0.05",
            ),
            _trade(
                executed_qty="3",
                execution_price="5",
                commission="0.20",
                slippage_cost="0.10",
            ),
        ],
        Decimal("43.456"),
        [],
    )

    assert metrics.final_equity == Decimal("1200.00")
    assert metrics.total_return_pct == Decimal("20.00")
    assert metrics.max_drawdown_pct == Decimal("-6.36")
    assert metrics.max_drawdown_pct <= Decimal("0")
    assert metrics.turnover == Decimal("35.00")
    assert metrics.max_concentration_pct == Decimal("43.46")
    assert metrics.total_costs == Decimal("0.45")


@pytest.mark.parametrize(
    ("period_days", "final_equity", "expected_cagr"),
    [
        (365, "110", Decimal("10.00")),
        (730, "121", Decimal("10.00")),
    ],
)
def test_calculates_cagr_for_one_and_two_year_periods(
    period_days: int,
    final_equity: str,
    expected_cagr: Decimal,
) -> None:
    start = datetime(2024, 1, 1, tzinfo=UTC)
    metrics = calculate_run_metrics(
        Decimal("100"),
        [
            _equity_point(start, "100"),
            _equity_point(start + timedelta(days=period_days), final_equity),
        ],
        [],
        Decimal("0"),
        [],
    )

    assert metrics.cagr_pct == expected_cagr


def test_sharpe_uses_daily_closes_from_moscow_calendar_days() -> None:
    start = datetime(2026, 3, 9, 21, tzinfo=UTC)
    daily_closes = ["100", "110", "104.5", "114.95"]
    daily_curve = [
        _equity_point(start + timedelta(days=index, hours=12), value)
        for index, value in enumerate(daily_closes)
    ]
    hourly_curve = [
        _equity_point(start, "40"),
        _equity_point(start + timedelta(hours=3), "70"),
        _equity_point(start + timedelta(hours=12), "100"),
        _equity_point(start + timedelta(days=1, hours=3), "140"),
        _equity_point(start + timedelta(days=1, hours=12), "110"),
        _equity_point(start + timedelta(days=2, hours=3), "80"),
        _equity_point(start + timedelta(days=2, hours=12), "104.5"),
        _equity_point(start + timedelta(days=3, hours=3), "150"),
        _equity_point(start + timedelta(days=3, hours=12), "114.95"),
    ]

    daily_metrics = calculate_run_metrics(
        Decimal("100"), daily_curve, [], Decimal("0"), []
    )
    hourly_metrics = calculate_run_metrics(
        Decimal("100"), hourly_curve, [], Decimal("0"), []
    )

    assert daily_metrics.sharpe_ratio is not None
    assert daily_metrics.sharpe_ratio == Decimal("9.1652")
    assert hourly_metrics.sharpe_ratio == daily_metrics.sharpe_ratio


def test_zero_daily_return_volatility_has_no_sharpe_ratio() -> None:
    start = datetime(2026, 3, 10, tzinfo=UTC)
    metrics = calculate_run_metrics(
        Decimal("100"),
        [
            _equity_point(start, "100"),
            _equity_point(start + timedelta(days=1), "110"),
            _equity_point(start + timedelta(days=2), "121"),
        ],
        [],
        Decimal("0"),
        [],
    )

    assert metrics.sharpe_ratio is None


def test_win_rate_counts_positive_closed_trade_pnls_only() -> None:
    metrics = calculate_run_metrics(
        Decimal("100"),
        [],
        [],
        Decimal("0"),
        [Decimal("10"), Decimal("1"), Decimal("-3"), Decimal("0")],
    )

    assert metrics.win_rate_pct == Decimal("50.00")


@pytest.mark.parametrize("initial_capital", [Decimal("0"), Decimal("-1")])
def test_non_positive_initial_capital_is_rejected(
    initial_capital: Decimal,
) -> None:
    with pytest.raises(DomainError):
        calculate_run_metrics(initial_capital, [], [], Decimal("0"), [])
