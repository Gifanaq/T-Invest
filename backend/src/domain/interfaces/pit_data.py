from abc import ABC, abstractmethod
from collections.abc import Sequence
from datetime import datetime

from src.domain.entities.trading import Candle


class PITDataProvider(ABC):
    @abstractmethod
    def get_bars(
        self,
        ticker: str,
        limit: int | None = None,
        as_of: datetime | None = None,
    ) -> Sequence[Candle]:
        """Return candles closed by the requested point in simulated time."""

    @abstractmethod
    def get_latest_bar(
        self, ticker: str, as_of: datetime | None = None
    ) -> Candle | None:
        """Return the latest candle closed by the requested point in simulated time."""
