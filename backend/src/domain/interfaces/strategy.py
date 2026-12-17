from abc import ABC, abstractmethod
from datetime import datetime

from src.domain.entities.enums import StrategyName
from src.domain.entities.trading import PortfolioSnapshot, StrategyStepOutput
from src.domain.interfaces.pit_data import PITDataProvider


class BaseStrategy(ABC):
    @property
    @abstractmethod
    def name(self) -> StrategyName:
        """Return the strategy identifier."""

    @abstractmethod
    def on_bar(
        self,
        current_time: datetime,
        data_provider: PITDataProvider,
        portfolio: PortfolioSnapshot,
    ) -> StrategyStepOutput:
        """Generate strategy output for the current time."""
