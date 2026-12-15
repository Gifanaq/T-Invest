from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


class EquityPointSchema(BaseModel):
    timestamp: datetime
    equity: Decimal
    cash: Decimal
    benchmark_equity: Decimal
    drawdown_pct: Decimal


class TradeLogItemSchema(BaseModel):
    timestamp: datetime
    ticker: str
    side: Literal["buy", "sell"]
    requested_qty: Decimal
    executed_qty: Decimal
    target_price: Decimal
    execution_price: Decimal
    commission: Decimal
    slippage_cost: Decimal
    total_cost: Decimal
    cash_after: Decimal
    position_after: Decimal
    avg_entry_price_after: Decimal


class ReportDataSchema(BaseModel):
    equity_curve: list[EquityPointSchema]
    trades: list[TradeLogItemSchema]
    indicators: dict[str, list[dict[str, object]]] = Field(default_factory=dict)
