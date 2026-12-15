from datetime import date
from decimal import Decimal
from typing import Final
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

from src.application.schemas import (
    ExecutionCostsConfig,
    StrategyConfig,
    StressScenarioConfig,
)

MIN_RESEARCH_DATE: Final = date(2020, 1, 1)
MAX_RESEARCH_DATE: Final = date(2024, 12, 31)
MIN_CAPITAL: Final = Decimal("0")
MAX_CAPITAL_DECIMAL_PLACES: Final = 2
MIN_TICKER_COUNT: Final = 1
BENCHMARK_TICKER: Final = "IMOEX"
DEFAULT_SEED: Final = 42


class BacktestRunRequest(BaseModel):
    dataset_id: UUID
    tickers: list[str] = Field(min_length=MIN_TICKER_COUNT)
    period_start: date
    period_end: date
    initial_capital: Decimal = Field(gt=MIN_CAPITAL)
    strategy: StrategyConfig
    execution_costs: ExecutionCostsConfig = Field(
        default_factory=ExecutionCostsConfig,
    )
    stress_scenario: StressScenarioConfig | None = None
    seed: int = DEFAULT_SEED

    @field_validator("tickers")
    @classmethod
    def normalize_tickers(cls, tickers: list[str]) -> list[str]:
        normalized_tickers = [ticker.strip().upper() for ticker in tickers]
        if any(not ticker for ticker in normalized_tickers):
            msg = "tickers must not contain empty strings"
            raise ValueError(msg)
        if len(normalized_tickers) != len(set(normalized_tickers)):
            msg = "tickers must not contain duplicates"
            raise ValueError(msg)
        if BENCHMARK_TICKER in normalized_tickers:
            msg = f"{BENCHMARK_TICKER} is a benchmark index and cannot be traded"
            raise ValueError(msg)
        return normalized_tickers

    @field_validator("initial_capital")
    @classmethod
    def validate_capital_decimal_places(cls, capital: Decimal) -> Decimal:
        decimal_places = capital.as_tuple().exponent
        if (
            not isinstance(decimal_places, int)
            or decimal_places < -MAX_CAPITAL_DECIMAL_PLACES
        ):
            msg = (
                "initial_capital must have no more than "
                f"{MAX_CAPITAL_DECIMAL_PLACES} decimal places"
            )
            raise ValueError(msg)
        return capital

    @model_validator(mode="after")
    def validate_period_and_stress_scenario(self) -> "BacktestRunRequest":
        if not MIN_RESEARCH_DATE <= self.period_start <= MAX_RESEARCH_DATE:
            msg = "period_start must be within the supported research period"
            raise ValueError(msg)
        if not MIN_RESEARCH_DATE <= self.period_end <= MAX_RESEARCH_DATE:
            msg = "period_end must be within the supported research period"
            raise ValueError(msg)
        if self.period_start >= self.period_end:
            msg = "period_start must be earlier than period_end"
            raise ValueError(msg)
        if self.stress_scenario is not None and (
            self.stress_scenario.start_date < self.period_start
            or self.stress_scenario.end_date > self.period_end
        ):
            msg = "stress_scenario dates must be within the backtest period"
            raise ValueError(msg)
        return self
