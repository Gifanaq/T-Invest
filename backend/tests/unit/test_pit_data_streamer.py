import csv
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import pytest

from src.application.schemas.strategies import BuyAndHoldConfig
from src.application.services.benchmark import ImoexBenchmarkTracker
from src.application.strategies.buy_and_hold import BuyAndHoldStrategy
from src.core.exceptions import (
    InvalidMarketDataError,
    MarketDataFileNotFoundError,
    PITViolationError,
)
from src.domain.entities.trading import PortfolioSnapshot
from src.infrastructure.adapters.pit_data_streamer import (
    PITDataStreamer,
    validate_dataset_files,
)

START = datetime(2026, 1, 1, tzinfo=UTC)
CSV_HEADER = ["begin", "end", "open", "close", "high", "low", "volume", "value"]


def _write_csv(
    directory: Path,
    ticker: str,
    rows: list[list[str]],
) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    csv_path = directory / f"{ticker}.csv"
    with csv_path.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output)
        writer.writerow(CSV_HEADER)
        writer.writerows(rows)
    return csv_path


def _csv_row(
    end: datetime,
    close: str,
    volume: str = "10",
    begin: datetime | None = None,
) -> list[str]:
    candle_begin = end - timedelta(hours=1) if begin is None else begin
    return [
        candle_begin.isoformat(),
        end.isoformat(),
        close,
        close,
        close,
        close,
        volume,
        str(Decimal(close) * Decimal("10")),
    ]


def test_validate_dataset_files_resolves_relative_path(tmp_path: Path) -> None:
    dataset_path = tmp_path / "dataset"
    _write_csv(dataset_path, "ABC", [_csv_row(START, "10")])

    assert (
        validate_dataset_files(
            Path("dataset"),
            ["ABC.csv"],
            base_dir=tmp_path,
        )
        == dataset_path.resolve()
    )


@pytest.mark.parametrize(
    ("storage_path", "filenames"),
    [
        ("missing", ["ABC.csv"]),
        ("dataset", ["missing.csv"]),
    ],
)
def test_validate_dataset_files_rejects_missing_paths(
    tmp_path: Path,
    storage_path: str,
    filenames: list[str],
) -> None:
    (tmp_path / "dataset").mkdir()

    with pytest.raises(MarketDataFileNotFoundError):
        validate_dataset_files(storage_path, filenames, base_dir=tmp_path)


def test_validate_dataset_files_rejects_empty_filename_list(tmp_path: Path) -> None:
    with pytest.raises(MarketDataFileNotFoundError):
        validate_dataset_files(tmp_path, [])


def test_reads_csv_and_parses_empty_volume_as_none(tmp_path: Path) -> None:
    _write_csv(
        tmp_path,
        "IMOEX",
        [_csv_row(START, "100", volume="")],
    )
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["IMOEX.csv"])

    assert list(streamer) == [START]
    latest = streamer.get_latest_bar("IMOEX")
    assert latest is not None
    assert latest.volume is None
    assert latest.close == Decimal("100")


def test_reads_offset_timestamps_as_utc(tmp_path: Path) -> None:
    _write_csv(
        tmp_path,
        "ABC",
        [
            [
                "2026-01-01T01:00:00+01:00",
                "2026-01-01T02:00:00+01:00",
                "10",
                "10",
                "10",
                "10",
                "1",
                "10",
            ]
        ],
    )
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])

    assert list(streamer) == [START + timedelta(hours=1)]


def test_rejects_csv_without_required_columns(tmp_path: Path) -> None:
    csv_path = tmp_path / "ABC.csv"
    csv_path.write_text("begin,end,close\n", encoding="utf-8")

    with pytest.raises(InvalidMarketDataError, match="missing required columns"):
        PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])


def test_rejects_empty_csv(tmp_path: Path) -> None:
    (tmp_path / "ABC.csv").write_text("", encoding="utf-8")

    with pytest.raises(InvalidMarketDataError, match="CSV file is empty"):
        PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])


def test_rejects_get_bars_before_iteration(tmp_path: Path) -> None:
    _write_csv(tmp_path, "ABC", [_csv_row(START, "10")])
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])

    with pytest.raises(InvalidMarketDataError, match="before iteration starts"):
        streamer.get_bars("ABC")


def test_each_iteration_only_exposes_closed_candles(tmp_path: Path) -> None:
    first_end = START + timedelta(hours=1)
    second_end = START + timedelta(hours=2)
    _write_csv(
        tmp_path,
        "ABC",
        [
            _csv_row(first_end, "10"),
            _csv_row(second_end, "11"),
        ],
    )
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])

    seen: list[tuple[datetime, tuple[datetime, ...]]] = []
    for current_time in streamer:
        bars = streamer.get_bars("ABC")
        seen.append((current_time, tuple(bar.end for bar in bars)))

    assert seen == [
        (first_end, (first_end,)),
        (second_end, (first_end, second_end)),
    ]


def test_as_of_can_restrict_history_to_an_earlier_point(tmp_path: Path) -> None:
    first_end = START + timedelta(hours=1)
    second_end = START + timedelta(hours=2)
    _write_csv(
        tmp_path,
        "ABC",
        [_csv_row(first_end, "10"), _csv_row(second_end, "11")],
    )
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])
    list(streamer)

    assert [bar.end for bar in streamer.get_bars("ABC", as_of=first_end)] == [
        first_end,
    ]


@pytest.mark.parametrize("method_name", ["get_bars", "get_latest_bar"])
def test_rejects_as_of_after_current_time(
    tmp_path: Path,
    method_name: str,
) -> None:
    _write_csv(tmp_path, "ABC", [_csv_row(START, "10")])
    streamer = PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])
    current_time = next(iter(streamer))

    with pytest.raises(PITViolationError):
        getattr(streamer, method_name)(
            "ABC",
            as_of=current_time + timedelta(minutes=1),
        )


def test_in_memory_provider_rejects_future_as_of(make_candle, make_provider) -> None:
    current_time = START + timedelta(hours=1)
    provider = make_provider(
        [make_candle("ABC", current_time)],
        current_time,
    )

    with pytest.raises(PITViolationError):
        provider.get_bars("ABC", as_of=current_time + timedelta(minutes=1))


def test_rejects_duplicate_candle_end_for_one_ticker(tmp_path: Path) -> None:
    duplicate_end = START + timedelta(hours=1)
    _write_csv(
        tmp_path,
        "ABC",
        [_csv_row(duplicate_end, "10"), _csv_row(duplicate_end, "11")],
    )

    with pytest.raises(InvalidMarketDataError, match="duplicate end times"):
        PITDataStreamer.from_csv_files(tmp_path, ["ABC.csv"])


def test_period_bounds_keep_history_and_do_not_step_benchmark_ticker(
    tmp_path: Path,
) -> None:
    before_period = START
    period_start = START + timedelta(hours=1)
    period_end = START + timedelta(hours=2)
    after_period = START + timedelta(hours=3)
    _write_csv(
        tmp_path,
        "ABC",
        [
            _csv_row(before_period, "9"),
            _csv_row(period_start, "10"),
            _csv_row(period_end, "11"),
        ],
    )
    _write_csv(
        tmp_path,
        "IMOEX",
        [
            _csv_row(period_start, "100"),
            _csv_row(after_period, "120"),
        ],
    )
    streamer = PITDataStreamer.from_csv_files(
        tmp_path,
        ["ABC.csv", "IMOEX.csv"],
        period_start=period_start,
        period_end=period_end,
        step_tickers=["ABC"],
    )

    step_times: list[datetime] = []
    for current_time in streamer:
        step_times.append(current_time)
        assert streamer.get_bars("ABC")[0].end == before_period
        assert streamer.get_latest_bar("IMOEX") is not None
        assert all(bar.end <= current_time for bar in streamer.get_bars("IMOEX"))

    assert step_times == [period_start, period_end]


def test_strategy_and_benchmark_repeat_deterministically(
    tmp_path: Path,
    make_portfolio: Callable[..., PortfolioSnapshot],
) -> None:
    first_end = START + timedelta(hours=1)
    second_end = START + timedelta(hours=2)
    _write_csv(
        tmp_path,
        "ABC",
        [_csv_row(first_end, "10"), _csv_row(second_end, "11")],
    )
    _write_csv(
        tmp_path,
        "IMOEX",
        [_csv_row(first_end, "100"), _csv_row(second_end, "110")],
    )
    streamer = PITDataStreamer.from_csv_files(
        tmp_path,
        ["ABC.csv", "IMOEX.csv"],
        step_tickers=["ABC"],
    )

    def run() -> list[tuple[datetime, tuple[str, ...], Decimal]]:
        strategy = BuyAndHoldStrategy(BuyAndHoldConfig(), ["ABC"])
        benchmark = ImoexBenchmarkTracker(Decimal("1000"))
        results: list[tuple[datetime, tuple[str, ...], Decimal]] = []
        for current_time in streamer:
            output = strategy.on_bar(
                current_time,
                streamer,
                make_portfolio(current_time),
            )
            benchmark_value = benchmark.step(current_time, streamer)
            results.append(
                (
                    current_time,
                    tuple(order.ticker for order in output.orders),
                    benchmark_value,
                ),
            )
        return results

    first_run = run()
    second_run = run()

    assert first_run == second_run
    assert [row[1] for row in first_run] == [("ABC",), ()]
    assert [row[2] for row in first_run] == [Decimal("1000.00"), Decimal("1100.00")]
