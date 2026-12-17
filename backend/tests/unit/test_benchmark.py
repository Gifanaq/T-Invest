from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from src.application.services.benchmark import (
    ImoexBenchmarkTracker,
    calculate_benchmark_series,
)
from src.core.exceptions import BenchmarkError

START = datetime(2026, 1, 1, tzinfo=UTC)


@pytest.mark.parametrize(
    ("close", "expected"),
    [("110.0005", Decimal("1100.01")), ("90.0005", Decimal("900.01"))],
)
def test_tracker_calculates_growth_and_decline(
    close: str,
    expected: Decimal,
    make_candle,
    make_provider,
) -> None:
    first_time = START + timedelta(hours=1)
    second_time = START + timedelta(hours=2)
    provider = make_provider(
        [
            make_candle("IMOEX", first_time, "100"),
            make_candle("IMOEX", second_time, close),
        ],
        first_time,
    )
    tracker = ImoexBenchmarkTracker(Decimal("1000"))

    assert tracker.step(first_time, provider) == Decimal("1000.00")
    provider.current_time = second_time
    assert tracker.step(second_time, provider) == expected


def test_tracker_returns_initial_capital_before_first_close(
    make_candle,
    make_provider,
) -> None:
    provider = make_provider(
        [make_candle("IMOEX", START + timedelta(hours=2), "100")],
        START + timedelta(hours=1),
    )

    assert ImoexBenchmarkTracker(Decimal("1000")).step(START, provider) == Decimal(
        "1000.00",
    )


def test_daily_benchmark_bars_are_forward_filled_without_lookahead(
    make_candle,
) -> None:
    first_end = START + timedelta(days=1)
    second_end = START + timedelta(days=2)
    bars = [
        make_candle("IMOEX", first_end, "100"),
        make_candle("IMOEX", second_end, "110"),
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


def test_returns_initial_capital_before_first_benchmark_bar(make_candle) -> None:
    timestamps = [START, START + timedelta(hours=1)]

    assert calculate_benchmark_series(
        timestamps,
        [make_candle("IMOEX", START + timedelta(days=1), "100")],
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
