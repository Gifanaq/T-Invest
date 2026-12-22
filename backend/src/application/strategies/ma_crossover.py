from collections.abc import Sequence
from datetime import datetime
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal

from src.application.schemas.strategies import MACrossoverConfig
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
INDICATOR_QUANTUM = Decimal("0.0001")


class MACrossoverStrategy(BaseStrategy):
    def __init__(self, config: MACrossoverConfig, tickers: Sequence[str]) -> None:
        normalized_tickers = tuple(ticker.strip().upper() for ticker in tickers)
        if not normalized_tickers:
            raise StrategyConfigurationError(ErrorMessage.STRATEGY_TICKERS_EMPTY)
        if any(not ticker for ticker in normalized_tickers):
            raise StrategyConfigurationError(ErrorMessage.TICKERS_EMPTY_STRING)
        if len(set(normalized_tickers)) != len(normalized_tickers):
            raise StrategyConfigurationError(ErrorMessage.TICKERS_DUPLICATES)

        self._config = config
        self._tickers = normalized_tickers
        self._per_ticker_weight = (Decimal("1") / len(normalized_tickers)).quantize(
            WEIGHT_QUANTUM,
            rounding=ROUND_DOWN,
        )
        if self._per_ticker_weight <= 0:
            raise StrategyConfigurationError(ErrorMessage.STRATEGY_WEIGHT_TOO_SMALL)

    @property
    def name(self) -> StrategyName:
        return StrategyName.MA_CROSSOVER

    def on_bar(
        self,
        current_time: datetime,
        data_provider: PITDataProvider,
        portfolio: PortfolioSnapshot,
    ) -> StrategyStepOutput:
        orders: list[OrderIntent] = []
        indicators: dict[str, dict[str, Decimal]] = {}

        for ticker in self._tickers:
            latest_bar = data_provider.get_latest_bar(ticker)
            if latest_bar is None or latest_bar.end != current_time:
                continue

            bars = data_provider.get_bars(ticker, limit=self._config.slow_window + 1)
            if len(bars) < self._config.slow_window + 1:
                continue

            prev_bars = bars[:-1]
            curr_bars = bars[1:]
            prev_fast = (
                sum(
                    (bar.close for bar in prev_bars[-self._config.fast_window :]),
                    Decimal("0"),
                )
                / self._config.fast_window
            )
            prev_slow = (
                sum(
                    (bar.close for bar in prev_bars[-self._config.slow_window :]),
                    Decimal("0"),
                )
                / self._config.slow_window
            )
            curr_fast = (
                sum(
                    (bar.close for bar in curr_bars[-self._config.fast_window :]),
                    Decimal("0"),
                )
                / self._config.fast_window
            )
            curr_slow = (
                sum(
                    (bar.close for bar in curr_bars[-self._config.slow_window :]),
                    Decimal("0"),
                )
                / self._config.slow_window
            )
            indicators[ticker] = {
                "sma_fast": curr_fast.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
                "sma_slow": curr_slow.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
            }

            position = portfolio.positions.get(ticker)
            if (
                prev_fast <= prev_slow
                and curr_fast > curr_slow
                and (position is None or position.quantity == 0)
            ):
                orders.append(
                    OrderIntent(
                        ticker=ticker,
                        side=OrderSide.BUY,
                        target_weight=self._per_ticker_weight,
                    )
                )
            elif (
                prev_fast >= prev_slow
                and curr_fast < curr_slow
                and position is not None
                and position.quantity > 0
            ):
                orders.append(
                    OrderIntent(
                        ticker=ticker,
                        side=OrderSide.SELL,
                        target_weight=Decimal("0"),
                    )
                )

        return StrategyStepOutput(orders=orders, indicators=indicators)
