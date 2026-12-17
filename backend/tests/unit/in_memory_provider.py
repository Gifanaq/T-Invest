from collections.abc import Sequence
from datetime import datetime

from src.domain.entities.trading import Candle
from src.domain.interfaces.pit_data import PITDataProvider


class InMemoryPITDataProvider(PITDataProvider):
    def __init__(
        self,
        bars: Sequence[Candle],
        current_time: datetime,
    ) -> None:
        self._bars = tuple(bars)
        self.current_time = current_time

    def get_bars(self, ticker: str, limit: int | None = None) -> Sequence[Candle]:
        closed_bars = tuple(
            bar
            for bar in self._bars
            if bar.ticker == ticker and bar.end <= self.current_time
        )
        if limit is None:
            return closed_bars
        return closed_bars[-limit:]

    def get_latest_bar(self, ticker: str) -> Candle | None:
        bars = self.get_bars(ticker)
        return bars[-1] if bars else None
