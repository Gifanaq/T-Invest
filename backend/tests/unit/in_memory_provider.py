from collections.abc import Sequence
from datetime import datetime

from src.core.exceptions import ErrorMessage, PITViolationError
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

    def get_bars(
        self,
        ticker: str,
        limit: int | None = None,
        as_of: datetime | None = None,
    ) -> Sequence[Candle]:
        if as_of is not None and as_of > self.current_time:
            raise PITViolationError(ErrorMessage.PIT_AS_OF_AFTER_CURRENT_TIME)
        effective_time = self.current_time if as_of is None else as_of
        closed_bars = tuple(
            bar
            for bar in self._bars
            if bar.ticker == ticker and bar.end <= effective_time
        )
        if limit is None:
            return closed_bars
        return closed_bars[-limit:]

    def get_latest_bar(
        self,
        ticker: str,
        as_of: datetime | None = None,
    ) -> Candle | None:
        bars = self.get_bars(ticker, as_of=as_of)
        return bars[-1] if bars else None
