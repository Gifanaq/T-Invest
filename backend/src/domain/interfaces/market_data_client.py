from abc import ABC, abstractmethod
from datetime import date

from src.domain.entities.market_data import InstrumentSpec, Quote


class MarketDataClient(ABC):
    @abstractmethod
    def get_instrument_spec(self, ticker: str, board_id: str) -> InstrumentSpec:
        pass

    @abstractmethod
    def get_candles(
        self,
        ticker: str,
        board_id: str,
        date_from: date,
        date_till: date,
        interval: int,
    ) -> list[Quote]:
        pass

    @abstractmethod
    def get_index_history(
        self,
        ticker: str,
        board_id: str,
        date_from: date,
        date_till: date,
        interval: int = 24,
    ) -> list[Quote]:
        pass
