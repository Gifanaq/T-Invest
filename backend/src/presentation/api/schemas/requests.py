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
from src.core.exceptions import ErrorMessage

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
    execution_costs: ExecutionCostsConfig
    stress_scenario: StressScenarioConfig | None = None
    seed: int = DEFAULT_SEED

    @field_validator("tickers")
    @classmethod
    def normalize_tickers(cls, tickers: list[str]) -> list[str]:
        normalized_tickers = [ticker.strip().upper() for ticker in tickers]
        if any(not ticker for ticker in normalized_tickers):
            raise ValueError(ErrorMessage.TICKERS_EMPTY_STRING)
        if len(normalized_tickers) != len(set(normalized_tickers)):
            raise ValueError(ErrorMessage.TICKERS_DUPLICATES)
        if BENCHMARK_TICKER in normalized_tickers:
            raise ValueError(ErrorMessage.BENCHMARK_TICKER_NOT_TRADABLE)
        return normalized_tickers

    @field_validator("initial_capital")
    @classmethod
    def validate_capital_decimal_places(cls, capital: Decimal) -> Decimal:
        decimal_places = capital.as_tuple().exponent
        if (
            not isinstance(decimal_places, int)
            or decimal_places < -MAX_CAPITAL_DECIMAL_PLACES
        ):
            raise ValueError(ErrorMessage.CAPITAL_TOO_MANY_DECIMAL_PLACES)
        return capital

    @model_validator(mode="after")
    def validate_period_and_stress_scenario(self) -> "BacktestRunRequest":
        if not MIN_RESEARCH_DATE <= self.period_start <= MAX_RESEARCH_DATE:
            raise ValueError(ErrorMessage.PERIOD_START_OUT_OF_RANGE)
        if not MIN_RESEARCH_DATE <= self.period_end <= MAX_RESEARCH_DATE:
            raise ValueError(ErrorMessage.PERIOD_END_OUT_OF_RANGE)
        if self.period_start >= self.period_end:
            raise ValueError(ErrorMessage.PERIOD_START_GE_END)
        if self.stress_scenario is not None and (
            self.stress_scenario.start_date < self.period_start
            or self.stress_scenario.end_date > self.period_end
        ):
            raise ValueError(ErrorMessage.STRESS_DATES_OUT_OF_PERIOD)
        return self
