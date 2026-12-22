from collections.abc import Sequence
from datetime import datetime
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal

from src.application.schemas.strategies import MeanReversionConfig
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


class MeanReversionStrategy(BaseStrategy):
    def __init__(
        self,
        config: MeanReversionConfig,
        tickers: Sequence[str],
    ) -> None:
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
        return StrategyName.MEAN_REVERSION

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

            bars = data_provider.get_bars(ticker, limit=self._config.window)
            if len(bars) < self._config.window:
                continue

            mean = sum((bar.close for bar in bars), Decimal("0")) / self._config.window
            variance = (
                sum(((bar.close - mean) ** 2 for bar in bars), Decimal("0"))
                / self._config.window
            )
            std = variance.sqrt()
            z_score = Decimal("0") if std == 0 else (latest_bar.close - mean) / std
            upper_band = mean + self._config.z_score_threshold * std
            lower_band = mean - self._config.z_score_threshold * std
            indicators[ticker] = {
                "mean": mean.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
                "upper_band": upper_band.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
                "lower_band": lower_band.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
                "z_score": z_score.quantize(
                    INDICATOR_QUANTUM,
                    rounding=ROUND_HALF_UP,
                ),
            }

            position = portfolio.positions.get(ticker)
            if z_score <= -self._config.z_score_threshold and (
                position is None or position.quantity == 0
            ):
                orders.append(
                    OrderIntent(
                        ticker=ticker,
                        side=OrderSide.BUY,
                        target_weight=self._per_ticker_weight,
                    )
                )
            elif (
                z_score >= Decimal("0")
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
