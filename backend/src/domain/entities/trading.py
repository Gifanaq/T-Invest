from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal

from src.core.exceptions import (
    ErrorMessage,
    InvalidMarketDataError,
    InvalidOrderError,
)
from src.domain.entities.enums import OrderSide


@dataclass(frozen=True, slots=True)
class Candle:
    ticker: str
    begin: datetime
    end: datetime
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: Decimal | None
    value: Decimal

    def __post_init__(self) -> None:
        if self.begin > self.end:
            raise InvalidMarketDataError(ErrorMessage.CANDLE_BEGIN_AFTER_END)
        if self.close <= 0:
            raise InvalidMarketDataError(ErrorMessage.CANDLE_CLOSE_NOT_POSITIVE)


@dataclass(frozen=True, slots=True)
class PositionSnapshot:
    ticker: str
    quantity: int
    avg_entry_price: Decimal
    market_value: Decimal


@dataclass(frozen=True, slots=True)
class PortfolioSnapshot:
    current_time: datetime
    cash: Decimal
    total_equity: Decimal
    positions: Mapping[str, PositionSnapshot]


@dataclass(frozen=True, slots=True)
class OrderIntent:
    ticker: str
    side: OrderSide
    target_weight: Decimal

    def __post_init__(self) -> None:
        if self.side is OrderSide.BUY and not (
            Decimal("0") < self.target_weight <= Decimal("1")
        ):
            raise InvalidOrderError(ErrorMessage.BUY_TARGET_WEIGHT_OUT_OF_RANGE)
        if self.side is OrderSide.SELL and not (
            Decimal("0") <= self.target_weight < Decimal("1")
        ):
            raise InvalidOrderError(ErrorMessage.SELL_TARGET_WEIGHT_OUT_OF_RANGE)


@dataclass(frozen=True, slots=True)
class StrategyStepOutput:
    orders: list[OrderIntent] = field(default_factory=list)
    indicators: dict[str, dict[str, Decimal]] = field(default_factory=dict)
