from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.schemas.strategies import MeanReversionConfig
from src.application.strategies.mean_reversion import MeanReversionStrategy
from src.core.exceptions import StrategyConfigurationError
from src.domain.entities.enums import OrderSide
from src.domain.entities.trading import PositionSnapshot

START = datetime(2026, 1, 1, tzinfo=UTC)
ZERO = Decimal("0")


def test_waits_until_full_window_is_available(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=2)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", current_time, "7"),
        ],
        current_time,
    )
    strategy = MeanReversionStrategy(
        MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
        ["ABC"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert output.orders == []
    assert output.indicators == {}


def test_negative_z_score_generates_buy_and_indicators(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=3)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", current_time, "7"),
        ],
        current_time,
    )
    strategy = MeanReversionStrategy(
        MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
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
    assert output.indicators["ABC"]["mean"] == Decimal("9.0000")
    assert output.indicators["ABC"]["upper_band"] == Decimal("10.4142")
    assert output.indicators["ABC"]["lower_band"] == Decimal("7.5858")
    assert output.indicators["ABC"]["z_score"] == Decimal("-1.4142")


def test_return_to_mean_sells_open_position(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=3)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "8"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", current_time, "12"),
        ],
        current_time,
    )
    strategy = MeanReversionStrategy(
        MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
        ["ABC"],
    )
    portfolio = make_portfolio(
        current_time,
        positions={
            "ABC": PositionSnapshot(
                ticker="ABC",
                quantity=1,
                avg_entry_price=Decimal("10"),
                market_value=Decimal("12"),
            ),
        },
    )

    output = strategy.on_bar(current_time, provider, portfolio)

    assert len(output.orders) == 1
    assert output.orders[0].side is OrderSide.SELL
    assert output.orders[0].target_weight == ZERO


def test_strong_positive_z_score_does_not_open_short(
    make_candle,
    make_portfolio,
    make_provider,
) -> None:
    current_time = START + timedelta(hours=3)
    provider = make_provider(
        [
            make_candle("ABC", START + timedelta(hours=1), "10"),
            make_candle("ABC", START + timedelta(hours=2), "10"),
            make_candle("ABC", current_time, "20"),
        ],
        current_time,
    )
    strategy = MeanReversionStrategy(
        MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
        ["ABC"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert output.orders == []


def test_zero_standard_deviation_has_zero_z_score_and_no_order(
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
    strategy = MeanReversionStrategy(
        MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
        ["ABC"],
    )

    output = strategy.on_bar(
        current_time,
        provider,
        make_portfolio(current_time),
    )

    assert output.orders == []
    assert output.indicators["ABC"]["z_score"] == ZERO


@pytest.mark.parametrize(
    "tickers",
    [[], ["  "], ["abc", " ABC "]],
)
def test_rejects_invalid_tickers(tickers: list[str]) -> None:
    with pytest.raises(StrategyConfigurationError):
        MeanReversionStrategy(
            MeanReversionConfig(window=3, z_score_threshold=Decimal("1")),
            tickers,
        )
