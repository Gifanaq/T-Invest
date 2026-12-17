from collections.abc import Sequence
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal
from itertools import pairwise

from src.core.exceptions import BenchmarkError, ErrorMessage
from src.domain.entities.trading import Candle
from src.domain.interfaces.pit_data import PITDataProvider

CURRENCY_QUANTUM = Decimal("0.01")


class ImoexBenchmarkTracker:
    def __init__(
        self,
        initial_capital: Decimal,
        benchmark_ticker: str = "IMOEX",
    ) -> None:
        if initial_capital <= 0:
            raise BenchmarkError(ErrorMessage.INITIAL_CAPITAL_NOT_POSITIVE)
        self._initial_capital = initial_capital
        self._benchmark_ticker = benchmark_ticker
        self._base_price: Decimal | None = None

    def step(
        self,
        current_time: datetime,
        data_provider: PITDataProvider,
    ) -> Decimal:
        latest_bar = data_provider.get_latest_bar(self._benchmark_ticker)
        if latest_bar is None or latest_bar.end > current_time:
            return self._initial_capital.quantize(
                CURRENCY_QUANTUM,
                rounding=ROUND_HALF_UP,
            )

        if self._base_price is None:
            self._base_price = latest_bar.close
        return (self._initial_capital * latest_bar.close / self._base_price).quantize(
            CURRENCY_QUANTUM,
            rounding=ROUND_HALF_UP,
        )


def calculate_benchmark_series(
    timestamps: Sequence[datetime],
    benchmark_bars: Sequence[Candle],
    initial_capital: Decimal,
) -> list[tuple[datetime, Decimal]]:
    if initial_capital <= 0:
        raise BenchmarkError(ErrorMessage.INITIAL_CAPITAL_NOT_POSITIVE)
    if any(left > right for left, right in pairwise(timestamps)):
        raise BenchmarkError(ErrorMessage.TIMESTAMPS_NOT_SORTED)
    if any(left.end > right.end for left, right in pairwise(benchmark_bars)):
        raise BenchmarkError(ErrorMessage.BENCHMARK_BARS_NOT_SORTED)

    results: list[tuple[datetime, Decimal]] = []
    bar_index = 0
    base_price: Decimal | None = None
    latest_close: Decimal | None = None

    for timestamp in timestamps:
        while (
            bar_index < len(benchmark_bars)
            and benchmark_bars[bar_index].end <= timestamp
        ):
            latest_close = benchmark_bars[bar_index].close
            if base_price is None:
                base_price = latest_close
            bar_index += 1

        if base_price is None or latest_close is None:
            value = initial_capital
        else:
            value = initial_capital * latest_close / base_price
        results.append(
            (
                timestamp,
                value.quantize(CURRENCY_QUANTUM, rounding=ROUND_HALF_UP),
            )
        )
    return results
