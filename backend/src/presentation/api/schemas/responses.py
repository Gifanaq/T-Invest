from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from src.application.schemas import (
    ReportDataSchema,
    RunMetricsSchema,
    SimulationPassportSchema,
)
from src.domain.entities.enums import (
    DatasetStatus,
    DataSource,
    InstrumentType,
    RunStatus,
    StrategyName,
)


class HealthResponse(BaseModel):
    status: Literal["ok"]


class SecurityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    dataset_id: UUID
    ticker: str
    shortname: str
    board_id: str
    instrument_type: InstrumentType
    currency: str
    lot_size: int
    min_step: Decimal
    decimals: int
    is_tradable: bool
    rows_count: int
    csv_filename: str
    created_at: datetime


class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    version: str
    name: str
    source: DataSource
    timeframe: str
    period_start: datetime
    period_end: datetime
    fetched_at: datetime
    securities_count: int
    rows_count: int
    checksum: str | None
    status: DatasetStatus
    error_message: str | None
    created_at: datetime
    securities: list[SecurityResponse] = Field(default_factory=list)


class BacktestRunCreatedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    status: RunStatus
    created_at: datetime


class RunSummaryResponse(RunMetricsSchema):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    dataset_id: UUID
    dataset_version: str
    status: RunStatus
    progress: int
    error_code: str | None
    error_message: str | None
    strategy_name: StrategyName
    tickers: list[str]
    benchmark_ticker: str
    period_start: datetime
    period_end: datetime
    initial_capital: Decimal
    seed: int
    code_version: str
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


class RunDetailResponse(RunSummaryResponse):
    passport_config: SimulationPassportSchema
    report_data: ReportDataSchema | None
