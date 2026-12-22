from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.schemas.simulation import (
    ExecutionCostsConfig,
    StressScenarioConfig,
)
from src.application.services.execution import (
    InstrumentConstraints,
    PortfolioExecutionEngine,
)
from src.core.exceptions import ExecutionError
from src.domain.entities.enums import OrderSide
from src.domain.entities.trading import OrderIntent

START = datetime(2026, 3, 10, 10, tzinfo=UTC)
TICKER = "SBER"


def _costs(
    *,
    commission_pct: str = "0",
    delay: int = 0,
    slippage_pct: str = "0",
    volume_share: str = "1",
) -> ExecutionCostsConfig:
    return ExecutionCostsConfig(
        commission_pct=Decimal(commission_pct),
        execution_delay_bars=delay,
        slippage_pct=Decimal(slippage_pct),
        max_volume_share=Decimal(volume_share),
    )


def _engine(
    capital: str = "1000",
    costs: ExecutionCostsConfig | None = None,
    *,
    lot_size: int = 1,
    min_step: str = "0.01",
    stress: StressScenarioConfig | None = None,
) -> PortfolioExecutionEngine:
    return PortfolioExecutionEngine(
        initial_capital=Decimal(capital),
        costs=_costs() if costs is None else costs,
        constraints={
            TICKER: InstrumentConstraints(
                ticker=TICKER,
                lot_size=lot_size,
                min_step=Decimal(min_step),
            ),
        },
        stress_scenario=stress,
    )


def _buy(weight: str) -> OrderIntent:
    return OrderIntent(TICKER, OrderSide.BUY, Decimal(weight))


def _sell(weight: str = "0") -> OrderIntent:
    return OrderIntent(TICKER, OrderSide.SELL, Decimal(weight))


def test_simple_buy_and_sell_tracks_cash_quantity_and_wap(make_candle) -> None:
    engine = _engine()
    engine.submit_orders([_buy("0.5")], START, 0)
    bought = engine.process_step(START, 0, {TICKER: make_candle(TICKER, START)})

    assert bought[0].log_item.executed_qty == Decimal("50")
    assert bought[0].log_item.avg_entry_price_after == Decimal("10.0000")
    assert engine.cash == Decimal("500.00")
    assert engine.snapshot(START).positions[TICKER].quantity == 50

    sell_time = START + timedelta(hours=1)
    engine.submit_orders([_sell()], sell_time, 1)
    sold = engine.process_step(
        sell_time,
        1,
        {TICKER: make_candle(TICKER, sell_time, "12")},
    )

    assert sold[0].log_item.executed_qty == Decimal("50")
    assert sold[0].log_item.cash_after == Decimal("1100.00")
    assert sold[0].log_item.avg_entry_price_after == Decimal("0.0000")
    assert sold[0].realized_pnl == Decimal("100.00")
    assert engine.cash == Decimal("1100.00")


def test_partial_sale_preserves_wap_and_tracks_realized_pnl(make_candle) -> None:
    engine = _engine()
    engine.submit_orders([_buy("1")], START, 0)
    engine.process_step(START, 0, {TICKER: make_candle(TICKER, START)})
    sell_time = START + timedelta(hours=1)
    engine.submit_orders([_sell()], sell_time, 1)

    sold = engine.process_step(
        sell_time,
        1,
        {TICKER: make_candle(TICKER, sell_time, "12", volume="20")},
    )
    position = engine.snapshot(sell_time).positions[TICKER]

    assert sold[0].log_item.executed_qty == Decimal("20")
    assert sold[0].realized_pnl == Decimal("40.00")
    assert sold[0].log_item.cash_after == Decimal("240.00")
    assert position.quantity == 80
    assert position.avg_entry_price == Decimal("10.0000")


def test_buy_averaging_uses_weighted_average_price(make_candle) -> None:
    engine = _engine()
    engine.submit_orders([_buy("0.5")], START, 0)
    engine.process_step(START, 0, {TICKER: make_candle(TICKER, START, "10")})
    next_time = START + timedelta(hours=1)
    engine.submit_orders([_buy("0.5")], next_time, 1)

    trades = engine.process_step(
        next_time,
        1,
        {TICKER: make_candle(TICKER, next_time, "5")},
    )

    assert trades[0].log_item.executed_qty == Decimal("25")
    assert engine.snapshot(next_time).positions[TICKER].quantity == 75
    assert trades[0].log_item.avg_entry_price_after == Decimal("8.3333")
    assert engine.cash == Decimal("375.00")


def test_fees_slippage_lot_and_step_rounding_keep_cash_nonnegative(
    make_candle,
) -> None:
    engine = _engine(
        costs=_costs(commission_pct="1", slippage_pct="1"),
        lot_size=10,
        min_step="0.05",
    )
    engine.submit_orders([_buy("1")], START, 0)
    bought = engine.process_step(
        START,
        0,
        {TICKER: make_candle(TICKER, START, "10.03")},
    )[0]

    assert bought.log_item.target_price == Decimal("10.0300")
    assert bought.log_item.execution_price == Decimal("10.1500")
    assert bought.log_item.executed_qty == Decimal("90")
    assert bought.log_item.commission == Decimal("9.14")
    assert bought.log_item.slippage_cost == Decimal("10.80")
    assert bought.log_item.total_cost == Decimal("19.94")
    assert bought.log_item.cash_after == Decimal("77.36")
    assert engine.cash >= Decimal("0")

    sell_time = START + timedelta(hours=1)
    engine.submit_orders([_sell()], sell_time, 1)
    sold = engine.process_step(
        sell_time,
        1,
        {TICKER: make_candle(TICKER, sell_time, "10.03")},
    )[0]
    assert sold.log_item.execution_price == Decimal("9.9000")
    assert sold.log_item.executed_qty == Decimal("90")
    assert sold.log_item.total_cost == Decimal("20.61")
    assert sold.log_item.cash_after == Decimal("959.45")
    assert engine.cash >= Decimal("0")


def test_partial_fills_continue_same_moscow_day_and_expire_afterward(
    make_candle,
) -> None:
    engine = _engine(costs=_costs(volume_share="0.2"), capital="500")
    engine.submit_orders([_buy("1")], START, 0)
    first_fill = engine.process_step(
        START,
        0,
        {TICKER: make_candle(TICKER, START, volume="100")},
    )
    assert first_fill[0].log_item.executed_qty == Decimal("20")
    assert engine.pending_orders_count == 1

    same_candle = engine.process_step(
        START,
        0,
        {TICKER: make_candle(TICKER, START, volume="100")},
    )
    assert same_candle == []

    same_day_time = START + timedelta(hours=1)
    second_fill = engine.process_step(
        same_day_time,
        1,
        {TICKER: make_candle(TICKER, same_day_time, volume="100")},
    )
    assert second_fill[0].log_item.executed_qty == Decimal("20")
    assert engine.pending_orders_count == 1

    next_moscow_day = datetime(2026, 3, 10, 21, tzinfo=UTC)
    expired = engine.process_step(
        next_moscow_day,
        2,
        {TICKER: make_candle(TICKER, next_moscow_day, volume="100")},
    )
    assert expired == []
    assert engine.pending_orders_count == 0
    assert [trade.log_item.executed_qty for trade in engine.executed_trades] == [
        Decimal("20"),
        Decimal("20"),
    ]


def test_execution_delay_defers_order_until_ready_step(make_candle) -> None:
    engine = _engine(costs=_costs(delay=2))
    engine.submit_orders([_buy("0.5")], START, 0)

    assert engine.process_step(START, 1, {TICKER: make_candle(TICKER, START)}) == []
    assert engine.pending_orders_count == 1
    assert len(engine.process_step(START, 2, {TICKER: make_candle(TICKER, START)})) == 1


def test_stress_scenarios_adjust_slippage_and_volume_and_allow_missing_volume(
    make_candle,
) -> None:
    volatility = StressScenarioConfig(
        type="volatility_spike",
        start_date=START.date(),
        end_date=START.date(),
        multiplier=Decimal("2"),
    )
    volatility_engine = _engine(
        costs=_costs(slippage_pct="1"),
        stress=volatility,
    )
    volatility_engine.submit_orders([_buy("1")], START, 0)
    volatile_trade = volatility_engine.process_step(
        START,
        0,
        {TICKER: make_candle(TICKER, START)},
    )[0]
    assert volatile_trade.log_item.execution_price == Decimal("10.2000")

    liquidity = StressScenarioConfig(
        type="liquidity_drop",
        start_date=START.date(),
        end_date=START.date(),
        multiplier=Decimal("0.5"),
    )
    liquidity_engine = _engine(stress=liquidity)
    liquidity_engine.submit_orders([_buy("1")], START, 0)
    limited_trade = liquidity_engine.process_step(
        START,
        0,
        {TICKER: make_candle(TICKER, START, volume="100")},
    )[0]
    assert limited_trade.log_item.executed_qty == Decimal("50")
    assert liquidity_engine.pending_orders_count == 1

    no_volume_time = START + timedelta(hours=1)
    no_volume_trades = liquidity_engine.process_step(
        no_volume_time,
        1,
        {TICKER: make_candle(TICKER, no_volume_time, volume=None)},
    )
    assert no_volume_trades == []
    assert liquidity_engine.pending_orders_count == 1


def test_tracks_max_concentration_and_nonpositive_drawdown(make_candle) -> None:
    engine = _engine()
    engine.submit_orders([_buy("0.5")], START, 0)
    engine.process_step(START, 0, {TICKER: make_candle(TICKER, START)})
    up_time = START + timedelta(hours=1)
    engine.process_step(
        up_time,
        1,
        {TICKER: make_candle(TICKER, up_time, "20")},
    )
    down_time = START + timedelta(hours=2)
    engine.process_step(
        down_time,
        2,
        {TICKER: make_candle(TICKER, down_time, "5")},
    )

    point = engine.build_equity_point(down_time, Decimal("1000"))
    assert engine.max_concentration_pct == Decimal("66.67")
    assert point.equity == Decimal("750.00")
    assert point.drawdown_pct == Decimal("-50.00")
    assert point.drawdown_pct <= Decimal("0")


@pytest.mark.parametrize(
    ("lot_size", "min_step"),
    [(0, "0.01"), (1, "0")],
)
def test_rejects_invalid_instrument_constraints(
    lot_size: int,
    min_step: str,
) -> None:
    with pytest.raises(ExecutionError):
        InstrumentConstraints(TICKER, lot_size, Decimal(min_step))


def test_rejects_constraints_with_mismatched_ticker() -> None:
    with pytest.raises(ExecutionError):
        PortfolioExecutionEngine(
            initial_capital=Decimal("1000"),
            costs=_costs(),
            constraints={
                TICKER: InstrumentConstraints("OTHER", 1, Decimal("0.01")),
            },
            stress_scenario=None,
        )
