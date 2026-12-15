from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel

from src.application.schemas.simulation import (
    ExecutionCostsConfig,
    StressScenarioConfig,
)
from src.application.schemas.strategies import StrategyConfig


class SimulationPassportSchema(BaseModel):
    dataset_id: UUID
    dataset_version: str
    tickers: list[str]
    benchmark_ticker: str
    period_start: date
    period_end: date
    initial_capital: Decimal
    seed: int
    code_version: str
    strategy: StrategyConfig
    execution_costs: ExecutionCostsConfig
    stress_scenario: StressScenarioConfig | None
