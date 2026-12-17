from abc import ABC, abstractmethod
from collections.abc import Sequence

from src.domain.entities.trading import Candle


class PITDataProvider(ABC):
    @abstractmethod
    def get_bars(self, ticker: str, limit: int | None = None) -> Sequence[Candle]:
        """Return closed candles sorted by end and available as of current_time."""

    @abstractmethod
    def get_latest_bar(self, ticker: str) -> Candle | None:
        """Return the latest candle closed as of current_time, if available."""
