from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, Field, model_validator

from src.core.exceptions import ErrorMessage
from src.domain.entities.enums import StrategyName

MIN_ALLOCATION_PCT = Decimal("0")
MAX_ALLOCATION_PCT = Decimal("100")
MIN_FAST_WINDOW = 1
MIN_SLOW_WINDOW = 2
MIN_MEAN_REVERSION_WINDOW = 2
MIN_Z_SCORE_THRESHOLD = Decimal("0")


class BuyAndHoldConfig(BaseModel):
    name: Literal[StrategyName.BUY_AND_HOLD] = StrategyName.BUY_AND_HOLD
    allocation_pct: Decimal = Field(
        default=Decimal("100.00"),
        gt=MIN_ALLOCATION_PCT,
        le=MAX_ALLOCATION_PCT,
    )


class MACrossoverConfig(BaseModel):
    name: Literal[StrategyName.MA_CROSSOVER] = StrategyName.MA_CROSSOVER
    fast_window: int = Field(ge=MIN_FAST_WINDOW)
    slow_window: int = Field(ge=MIN_SLOW_WINDOW)

    @model_validator(mode="after")
    def validate_window_order(self) -> "MACrossoverConfig":
        if self.fast_window >= self.slow_window:
            raise ValueError(ErrorMessage.FAST_WINDOW_GE_SLOW_WINDOW)
        return self


class MeanReversionConfig(BaseModel):
    name: Literal[StrategyName.MEAN_REVERSION] = StrategyName.MEAN_REVERSION
    window: int = Field(ge=MIN_MEAN_REVERSION_WINDOW)
    z_score_threshold: Decimal = Field(gt=MIN_Z_SCORE_THRESHOLD)


StrategyConfig = Annotated[
    BuyAndHoldConfig | MACrossoverConfig | MeanReversionConfig,
    Field(discriminator="name"),
]
