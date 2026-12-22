from collections.abc import Callable, Mapping, Sequence
from datetime import datetime, timedelta
from decimal import Decimal

import pytest

from src.domain.entities.trading import (
    Candle,
    PortfolioSnapshot,
    PositionSnapshot,
)
from tests.unit.in_memory_provider import InMemoryPITDataProvider


@pytest.fixture
def make_candle() -> Callable[..., Candle]:
    def factory(
        ticker: str,
        end: datetime,
        close: Decimal | str = Decimal("10"),
        volume: Decimal | str | None = Decimal("100"),
    ) -> Candle:
        close_price = Decimal(close)
        return Candle(
            ticker=ticker,
            begin=end - timedelta(hours=1),
            end=end,
            open=close_price,
            high=close_price,
            low=close_price,
            close=close_price,
            volume=None if volume is None else Decimal(volume),
            value=close_price * (Decimal("0") if volume is None else Decimal(volume)),
        )

    return factory


@pytest.fixture
def make_portfolio() -> Callable[..., PortfolioSnapshot]:
    def factory(
        current_time: datetime,
        cash: Decimal | str = Decimal("1000"),
        total_equity: Decimal | str = Decimal("1000"),
        positions: Mapping[str, PositionSnapshot] | None = None,
    ) -> PortfolioSnapshot:
        return PortfolioSnapshot(
            current_time=current_time,
            cash=Decimal(cash),
            total_equity=Decimal(total_equity),
            positions={} if positions is None else positions,
        )

    return factory


@pytest.fixture
def make_provider() -> Callable[..., InMemoryPITDataProvider]:
    def factory(
        bars: Sequence[Candle],
        current_time: datetime,
    ) -> InMemoryPITDataProvider:
        return InMemoryPITDataProvider(bars, current_time)

    return factory
