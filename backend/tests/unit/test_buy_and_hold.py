from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.schemas.strategies import BuyAndHoldConfig
from src.application.strategies.buy_and_hold import BuyAndHoldStrategy
from src.core.exceptions import (
    InvalidMarketDataError,
    InvalidOrderError,
    StrategyConfigurationError,
)
from src.domain.entities.enums import OrderSide
from src.domain.entities.trading import (
    Candle,
    OrderIntent,
)

START = datetime(2026, 1, 1, tzinfo=UTC)
ZERO = Decimal("0")


def test_buy_and_hold_enters_once_and_holds(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    bars = [make_candle("ABC", START + timedelta(hours=index)) for index in range(1, 4)]
    provider = make_provider(bars, START + timedelta(hours=1))
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["ABC"],
    )

    first = strategy.on_bar(
        provider.current_time,
        provider,
        make_portfolio(provider.current_time),
    )
    provider.current_time += timedelta(hours=1)
    second = strategy.on_bar(
        provider.current_time,
        provider,
        make_portfolio(provider.current_time),
    )
    provider.current_time += timedelta(hours=1)
    third = strategy.on_bar(
        provider.current_time,
        provider,
        make_portfolio(provider.current_time),
    )

    assert len(first.orders) == 1
    assert first.orders[0].target_weight == Decimal("1.000000")
    assert second.orders == []
    assert third.orders == []


def test_multiple_tickers_receive_equal_weights_within_allocation(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["aaa", "BBB", "ccc"],
    )
    provider = make_provider(
        [
            make_candle(ticker, START + timedelta(hours=1))
            for ticker in ("AAA", "BBB", "CCC")
        ],
        START + timedelta(hours=1),
    )

    output = strategy.on_bar(
        provider.current_time,
        provider,
        make_portfolio(provider.current_time),
    )

    weights = [order.target_weight for order in output.orders]
    assert weights == [Decimal("0.333333")] * 3
    assert sum(weights, ZERO) <= Decimal("1.0")


def test_ticker_enters_when_its_first_bar_becomes_available(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    first_time = START + timedelta(hours=1)
    second_time = START + timedelta(hours=2)
    provider = make_provider(
        [make_candle("FIRST", first_time), make_candle("LATER", second_time)],
        first_time,
    )
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["FIRST", "LATER"],
    )

    first = strategy.on_bar(
        first_time,
        provider,
        make_portfolio(first_time),
    )
    provider.current_time = second_time
    second = strategy.on_bar(
        second_time,
        provider,
        make_portfolio(second_time),
    )

    assert [order.ticker for order in first.orders] == ["FIRST"]
    assert [order.ticker for order in second.orders] == ["LATER"]


def test_rejects_empty_or_duplicate_tickers() -> None:
    config = BuyAndHoldConfig(allocation_pct=Decimal("100"))

    with pytest.raises(StrategyConfigurationError):
        BuyAndHoldStrategy(config, [])
    with pytest.raises(StrategyConfigurationError):
        BuyAndHoldStrategy(config, ["  "])
    with pytest.raises(StrategyConfigurationError):
        BuyAndHoldStrategy(config, ["abc", " ABC "])


@pytest.mark.parametrize(
    ("side", "weight"),
    [
        (OrderSide.BUY, ZERO),
        (OrderSide.BUY, Decimal("1.01")),
        (OrderSide.SELL, Decimal("-0.01")),
        (OrderSide.SELL, Decimal("1")),
    ],
)
def test_order_intent_rejects_invalid_target_weight(
    side: OrderSide,
    weight: Decimal,
) -> None:
    with pytest.raises(InvalidOrderError):
        OrderIntent(ticker="ABC", side=side, target_weight=weight)


def test_candle_rejects_begin_after_end() -> None:
    with pytest.raises(InvalidMarketDataError):
        Candle(
            ticker="ABC",
            begin=START + timedelta(hours=1),
            end=START,
            open=Decimal("10"),
            high=Decimal("10"),
            low=Decimal("10"),
            close=Decimal("10"),
            volume=Decimal("1"),
            value=Decimal("10"),
        )
