from decimal import Decimal

from pydantic import BaseModel


class RunMetricsSchema(BaseModel):
    total_return_pct: Decimal | None
    max_drawdown_pct: Decimal | None
    turnover: Decimal | None
    max_concentration_pct: Decimal | None
    total_costs: Decimal | None
    final_equity: Decimal | None = None
    cagr_pct: Decimal | None = None
    sharpe_ratio: Decimal | None = None
    win_rate_pct: Decimal | None = None
    trades_count: int | None = None
