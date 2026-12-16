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
    PortfolioSnapshot,
)
from tests.unit.in_memory_provider import InMemoryPITDataProvider

START = datetime(2026, 1, 1, tzinfo=UTC)
ZERO = Decimal("0")


def candle(ticker: str, end: datetime) -> Candle:
    return Candle(
        ticker=ticker,
        begin=end - timedelta(hours=1),
        end=end,
        open=Decimal("10"),
        high=Decimal("11"),
        low=Decimal("9"),
        close=Decimal("10"),
        volume=Decimal("100"),
        value=Decimal("1000"),
    )


def portfolio(current_time: datetime) -> PortfolioSnapshot:
    return PortfolioSnapshot(
        current_time=current_time,
        cash=Decimal("1000"),
        total_equity=Decimal("1000"),
        positions={},
    )


def test_buy_and_hold_enters_once_and_holds() -> None:
    bars = [candle("ABC", START + timedelta(hours=index)) for index in range(1, 4)]
    provider = InMemoryPITDataProvider(bars, START + timedelta(hours=1))
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["ABC"],
    )

    first = strategy.on_bar(
        provider.current_time, provider, portfolio(provider.current_time)
    )
    provider.current_time += timedelta(hours=1)
    second = strategy.on_bar(
        provider.current_time, provider, portfolio(provider.current_time)
    )
    provider.current_time += timedelta(hours=1)
    third = strategy.on_bar(
        provider.current_time, provider, portfolio(provider.current_time)
    )

    assert len(first.orders) == 1
    assert first.orders[0].target_weight == Decimal("1.000000")
    assert second.orders == []
    assert third.orders == []


def test_multiple_tickers_receive_equal_weights_within_allocation() -> None:
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["aaa", "BBB", "ccc"],
    )
    provider = InMemoryPITDataProvider(
        [
            candle(ticker, START + timedelta(hours=1))
            for ticker in ("AAA", "BBB", "CCC")
        ],
        START + timedelta(hours=1),
    )

    output = strategy.on_bar(
        provider.current_time, provider, portfolio(provider.current_time)
    )

    weights = [order.target_weight for order in output.orders]
    assert weights == [Decimal("0.333333")] * 3
    assert sum(weights, ZERO) <= Decimal("1.0")


def test_ticker_enters_when_its_first_bar_becomes_available() -> None:
    first_time = START + timedelta(hours=1)
    second_time = START + timedelta(hours=2)
    provider = InMemoryPITDataProvider(
        [candle("FIRST", first_time), candle("LATER", second_time)],
        first_time,
    )
    strategy = BuyAndHoldStrategy(
        BuyAndHoldConfig(allocation_pct=Decimal("100")),
        ["FIRST", "LATER"],
    )

    first = strategy.on_bar(first_time, provider, portfolio(first_time))
    provider.current_time = second_time
    second = strategy.on_bar(second_time, provider, portfolio(second_time))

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
