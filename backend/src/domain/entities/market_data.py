from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal


@dataclass(frozen=True, slots=True)
class Quote:
    begin: datetime
    end: datetime
    open: Decimal
    close: Decimal
    high: Decimal
    low: Decimal
    volume: Decimal | None
    value: Decimal


@dataclass(frozen=True, slots=True)
class InstrumentSpec:
    ticker: str
    board_id: str
    shortname: str
    currency: str
    lot_size: int
    min_step: Decimal
    decimals: int
    is_tradable: bool
