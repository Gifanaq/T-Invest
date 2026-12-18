from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from src.domain.entities.enums import InstrumentType


@dataclass(frozen=True, slots=True)
class DatasetRegistration:
    id: UUID
    version: str
    name: str
    timeframe: int
    storage_path: str
    period_start: datetime
    period_end: datetime
    fetched_at: datetime
    securities_count: int
    rows_count: int
    checksum: str


@dataclass(frozen=True, slots=True)
class SecurityRegistration:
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


@dataclass(frozen=True, slots=True)
class StoredCsvFile:
    storage_path: str
    csv_filename: str
    checksum: str


@dataclass(frozen=True, slots=True)
class FetchDatasetRequest:
    tickers: list[str]
    board_id: str
    index_board_id: str
    date_from: date
    date_till: date
    timeframe: int
    include_index: bool
    version: str
    name: str
