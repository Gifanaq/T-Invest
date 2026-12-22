from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, String, Uuid
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.domain.entities.enums import RunStatus, StrategyName
from src.infrastructure.db.models.base import Base, TimestampMixin, enum_values

if TYPE_CHECKING:
    from src.infrastructure.db.models.dataset import DatasetModel


class RunModel(TimestampMixin, Base):
    __tablename__ = "runs"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    dataset_id: Mapped[UUID] = mapped_column(
        Uuid,
        ForeignKey("datasets.id", ondelete="RESTRICT"),
        index=True,
    )
    dataset_version: Mapped[str] = mapped_column(String)
    status: Mapped[RunStatus] = mapped_column(
        Enum(RunStatus, native_enum=False, values_callable=enum_values),
        index=True,
    )
    progress: Mapped[int] = mapped_column(Integer)
    error_code: Mapped[str | None] = mapped_column(String, nullable=True)
    error_message: Mapped[str | None] = mapped_column(String, nullable=True)
    strategy_name: Mapped[StrategyName] = mapped_column(
        Enum(StrategyName, native_enum=False, values_callable=enum_values),
        index=True,
    )
    tickers: Mapped[list[str]] = mapped_column(JSONB)
    benchmark_ticker: Mapped[str] = mapped_column(String, default="IMOEX")
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    initial_capital: Mapped[Decimal] = mapped_column(Numeric(18, 2))
    seed: Mapped[int] = mapped_column(Integer)
    code_version: Mapped[str] = mapped_column(String)
    passport_config: Mapped[dict[str, object]] = mapped_column(JSONB)
    total_return_pct: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
    )
    max_drawdown_pct: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
    )
    turnover: Mapped[Decimal | None] = mapped_column(Numeric(20, 2), nullable=True)
    max_concentration_pct: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
    )
    total_costs: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    final_equity: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    cagr_pct: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    sharpe_ratio: Mapped[Decimal | None] = mapped_column(Numeric(10, 4), nullable=True)
    win_rate_pct: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    trades_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    report_data: Mapped[dict[str, object] | None] = mapped_column(JSONB, nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    finished_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    dataset: Mapped["DatasetModel"] = relationship(back_populates="runs")
