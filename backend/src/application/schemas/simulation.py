from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator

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
        default=Decimal("0.05"),
        ge=MIN_COMMISSION_PCT,
        le=MAX_COMMISSION_PCT,
    )
    execution_delay_bars: int = Field(
        default=MIN_EXECUTION_DELAY_BARS,
        ge=MIN_EXECUTION_DELAY_BARS,
    )
    slippage_pct: Decimal = Field(
        default=Decimal("0.00"),
        ge=MIN_SLIPPAGE_PCT,
        le=MAX_SLIPPAGE_PCT,
    )
    max_volume_share: Decimal = Field(
        default=Decimal("1.00"),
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
            msg = "start_date must be less than or equal to end_date"
            raise ValueError(msg)
        if self.type == "volatility_spike":
            if self.multiplier <= NEUTRAL_STRESS_MULTIPLIER:
                msg = "volatility_spike multiplier must be greater than 1"
                raise ValueError(msg)
        elif self.multiplier >= NEUTRAL_STRESS_MULTIPLIER:
            msg = "liquidity_drop multiplier must be less than 1"
            raise ValueError(msg)
        return self
