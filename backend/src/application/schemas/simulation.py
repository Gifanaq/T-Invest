from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from src.core.exceptions import ErrorMessage

MIN_COMMISSION_PCT = Decimal("0")
MAX_COMMISSION_PCT = Decimal("10")
MIN_EXECUTION_DELAY_BARS = 0
MIN_SLIPPAGE_PCT = Decimal("0")
MAX_SLIPPAGE_PCT = Decimal("10")
MIN_MAX_VOLUME_SHARE = Decimal("0")
MAX_MAX_VOLUME_SHARE = Decimal("1")
MIN_STRESS_MULTIPLIER = Decimal("0")
NEUTRAL_STRESS_MULTIPLIER = Decimal("1")


class ExecutionCostsConfig(BaseModel):
    commission_pct: Decimal = Field(
        ge=MIN_COMMISSION_PCT,
        le=MAX_COMMISSION_PCT,
    )
    execution_delay_bars: int = Field(ge=MIN_EXECUTION_DELAY_BARS)
    slippage_pct: Decimal = Field(
        ge=MIN_SLIPPAGE_PCT,
        le=MAX_SLIPPAGE_PCT,
    )
    max_volume_share: Decimal = Field(
        gt=MIN_MAX_VOLUME_SHARE,
        le=MAX_MAX_VOLUME_SHARE,
    )


class StressScenarioConfig(BaseModel):
    type: Literal["volatility_spike", "liquidity_drop"]
    start_date: date
    end_date: date
    multiplier: Decimal = Field(gt=MIN_STRESS_MULTIPLIER)

    @model_validator(mode="after")
    def validate_scenario(self) -> "StressScenarioConfig":
        if self.start_date > self.end_date:
            raise ValueError(ErrorMessage.STRESS_START_AFTER_END)
        if self.type == "volatility_spike":
            if self.multiplier <= NEUTRAL_STRESS_MULTIPLIER:
                raise ValueError(ErrorMessage.VOLATILITY_MULTIPLIER_TOO_LOW)
        elif self.multiplier >= NEUTRAL_STRESS_MULTIPLIER:
            raise ValueError(ErrorMessage.LIQUIDITY_MULTIPLIER_OUT_OF_RANGE)
        return self
