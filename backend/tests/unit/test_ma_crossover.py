from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.schemas.strategies import MACrossoverConfig
from src.application.strategies.ma_crossover import MACrossoverStrategy
from src.core.exceptions import StrategyConfigurationError
from src.domain.entities.enums import OrderSide
from src.domain.entities.trading import PositionSnapshot

START = datetime(2026, 1, 1, tzinfo=UTC)
ZERO = Decimal("0")


def test_waits_until_enough_bars_are_available(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=3)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", current_time, "10"),
        ],
        current_time,
    )
    strategy = MACrossoverStrategy(
        MACrossoverConfig(fast_window=2, slow_window=3),
        ["ABC"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert output.orders == []
    assert output.indicators == {}


def test_bullish_cross_generates_buy_and_indicators(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=4)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", START + timedelta(hours=3), "10"),
            make_candle("ABC", current_time, "20"),
        ],
        current_time,
    )
    strategy = MACrossoverStrategy(
        MACrossoverConfig(fast_window=2, slow_window=3),
        ["ABC"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert len(output.orders) == 1
    assert output.orders[0].side is OrderSide.BUY
    assert output.orders[0].target_weight == Decimal("1.000000")
    assert output.indicators == {
        "ABC": {
            "sma_fast": Decimal("15.0000"),
            "sma_slow": Decimal("13.3333"),
        },
    }


def test_bullish_cross_does_not_buy_when_position_is_open(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=4)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", START + timedelta(hours=3), "10"),
            make_candle("ABC", current_time, "20"),
        ],
        current_time,
    )
    strategy = MACrossoverStrategy(
        MACrossoverConfig(fast_window=2, slow_window=3),
        ["ABC"],
    )
    portfolio = make_portfolio(
        current_time,
        positions={
            "ABC": PositionSnapshot(
                ticker="ABC",
                quantity=1,
                avg_entry_price=Decimal("10"),
                market_value=Decimal("10"),
            ),
        },
    )

    output = strategy.on_bar(current_time, provider, portfolio)

    assert output.orders == []


def test_bearish_cross_sells_only_an_open_position(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=4)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "20"),
            make_candle("ABC", START + timedelta(hours=3), "30"),
            make_candle("ABC", current_time, "5"),
        ],
        current_time,
    )
    strategy = MACrossoverStrategy(
        MACrossoverConfig(fast_window=2, slow_window=3),
        ["ABC"],
    )

    closed_output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )
    open_portfolio = make_portfolio(
        current_time,
        positions={
            "ABC": PositionSnapshot(
                ticker="ABC",
                quantity=1,
                avg_entry_price=Decimal("10"),
                market_value=Decimal("5"),
            ),
        },
    )
    open_output = strategy.on_bar(current_time, provider, open_portfolio)

    assert closed_output.orders == []
    assert len(open_output.orders) == 1
    assert open_output.orders[0].side is OrderSide.SELL
    assert open_output.orders[0].target_weight == ZERO


def test_multiple_tickers_have_equal_weights_and_stale_ticker_is_skipped(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=4)
    provider = make_provider(
        [
            make_candle("AAA", START + timedelta(hours=1), "10"),
            make_candle("AAA", START + timedelta(hours=2), "10"),
            make_candle("AAA", START + timedelta(hours=3), "10"),
            make_candle("AAA", current_time, "20"),
            make_candle("BBB", START + timedelta(hours=1), "10"),
            make_candle("BBB", START + timedelta(hours=2), "10"),
            make_candle("BBB", START + timedelta(hours=3), "10"),
        ],
        current_time,
    )
    strategy = MACrossoverStrategy(
        MACrossoverConfig(fast_window=2, slow_window=3),
        ["aaa", "bbb"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert [order.ticker for order in output.orders] == ["AAA"]
    assert output.orders[0].target_weight == Decimal("0.500000")
    assert sum(
        (order.target_weight for order in output.orders),
        ZERO,
    ) <= Decimal("1.0")
    assert set(output.indicators) == {"AAA"}


@pytest.mark.parametrize(
    "tickers",
    [[], ["  "], ["abc", " ABC "]],
)
def test_rejects_invalid_tickers(tickers: list[str]) -> None:
    with pytest.raises(StrategyConfigurationError):
        MACrossoverStrategy(
            MACrossoverConfig(fast_window=2, slow_window=3),
            tickers,
        )
