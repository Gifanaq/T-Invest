from collections.abc import Sequence
from datetime import datetime
from decimal import ROUND_DOWN, Decimal

from src.application.schemas.strategies import BuyAndHoldConfig
from src.core.exceptions import ErrorMessage, StrategyConfigurationError
from src.domain.entities.enums import OrderSide, StrategyName
from src.domain.entities.trading import (
    OrderIntent,
    PortfolioSnapshot,
    StrategyStepOutput,
)
from src.domain.interfaces.pit_data import PITDataProvider
from src.domain.interfaces.strategy import BaseStrategy

WEIGHT_QUANTUM = Decimal("0.000001")
PERCENTAGE_BASE = Decimal("100")


class BuyAndHoldStrategy(BaseStrategy):
    def __init__(self, config: BuyAndHoldConfig, tickers: Sequence[str]) -> None:
        normalized_tickers = tuple(ticker.strip().upper() for ticker in tickers)
        if not normalized_tickers:
            raise StrategyConfigurationError(ErrorMessage.STRATEGY_TICKERS_EMPTY)
        if any(not ticker for ticker in normalized_tickers):
            raise StrategyConfigurationError(ErrorMessage.TICKERS_EMPTY_STRING)
        if len(set(normalized_tickers)) != len(normalized_tickers):
            raise StrategyConfigurationError(ErrorMessage.TICKERS_DUPLICATES)

        self._tickers = normalized_tickers
        self._per_ticker_weight = (
            config.allocation_pct / PERCENTAGE_BASE / len(normalized_tickers)
        ).quantize(WEIGHT_QUANTUM, rounding=ROUND_DOWN)
        if self._per_ticker_weight <= 0:
            raise StrategyConfigurationError(ErrorMessage.STRATEGY_WEIGHT_TOO_SMALL)
        self._entered_tickers: set[str] = set()

    @property
    def name(self) -> StrategyName:
        return StrategyName.BUY_AND_HOLD

    def on_bar(
        self,
        current_time: datetime,
        data_provider: PITDataProvider,
        portfolio: PortfolioSnapshot,
    ) -> StrategyStepOutput:
        orders: list[OrderIntent] = []
        for ticker in self._tickers:
            position = portfolio.positions.get(ticker)
            if ticker in self._entered_tickers or (
                position is not None and position.quantity != 0
            ):
                continue
            latest_bar = data_provider.get_latest_bar(ticker)
            if latest_bar is None or latest_bar.end > current_time:
                continue
            orders.append(
                OrderIntent(
                    ticker=ticker,
                    side=OrderSide.BUY,
                    target_weight=self._per_ticker_weight,
                )
            )
            self._entered_tickers.add(ticker)

        return StrategyStepOutput(orders=orders)
