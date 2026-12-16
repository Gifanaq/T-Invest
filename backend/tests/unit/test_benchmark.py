from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.services.benchmark import (
    ImoexBenchmarkTracker,
    calculate_benchmark_series,
)
from src.core.exceptions import BenchmarkError
from src.domain.entities.trading import Candle
from tests.unit.in_memory_provider import InMemoryPITDataProvider

START = datetime(2026, 1, 1, tzinfo=UTC)


def candle(ticker: str, end: datetime, close: str) -> Candle:
    close_price = Decimal(close)
    return Candle(
        ticker=ticker,
        begin=end - timedelta(hours=1),
        end=end,
        open=close_price,
        high=close_price,
        low=close_price,
        close=close_price,
        volume=Decimal("100"),
        value=close_price * Decimal("100"),
    )


@pytest.mark.parametrize(
    ("close", "expected"),
    [("110.0005", Decimal("1100.01")), ("90.0005", Decimal("900.01"))],
)
def test_tracker_calculates_growth_and_decline(
    close: str,
    expected: Decimal,
) -> None:
    first_time = START + timedelta(hours=1)
    second_time = START + timedelta(hours=2)
    provider = InMemoryPITDataProvider(
        [candle("IMOEX", first_time, "100"), candle("IMOEX", second_time, close)],
        first_time,
    )
    tracker = ImoexBenchmarkTracker(Decimal("1000"))

    assert tracker.step(first_time, provider) == Decimal("1000.00")
    provider.current_time = second_time
    assert tracker.step(second_time, provider) == expected


def test_tracker_returns_initial_capital_before_first_close() -> None:
    provider = InMemoryPITDataProvider(
        [candle("IMOEX", START + timedelta(hours=2), "100")],
        START + timedelta(hours=1),
    )

    assert ImoexBenchmarkTracker(Decimal("1000")).step(START, provider) == Decimal(
        "1000.00",
    )


def test_daily_benchmark_bars_are_forward_filled_without_lookahead() -> None:
    first_end = START + timedelta(days=1)
    second_end = START + timedelta(days=2)
    bars = [
        candle("IMOEX", first_end, "100"),
        candle("IMOEX", second_end, "110"),
    ]
    timestamps = [
        START + timedelta(hours=12),
        first_end,
        first_end + timedelta(hours=12),
        second_end,
    ]

    series = calculate_benchmark_series(timestamps, bars, Decimal("1000"))

    assert series == [
        (timestamps[0], Decimal("1000.00")),
        (timestamps[1], Decimal("1000.00")),
        (timestamps[2], Decimal("1000.00")),
        (timestamps[3], Decimal("1100.00")),
    ]


def test_returns_initial_capital_before_first_benchmark_bar() -> None:
    timestamps = [START, START + timedelta(hours=1)]

    assert calculate_benchmark_series(
        timestamps,
        [candle("IMOEX", START + timedelta(days=1), "100")],
        Decimal("1234.567"),
    ) == [
        (timestamps[0], Decimal("1234.57")),
        (timestamps[1], Decimal("1234.57")),
    ]


def test_rejects_nonascending_timestamps() -> None:
    with pytest.raises(BenchmarkError):
        calculate_benchmark_series(
            [START + timedelta(hours=1), START],
            [],
            Decimal("1000"),
        )
