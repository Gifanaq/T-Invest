from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.domain.entities.enums import InstrumentType
from src.infrastructure.db.models.base import Base, TimestampMixin, enum_values

if TYPE_CHECKING:
    from src.infrastructure.db.models.dataset import DatasetModel


class SecurityModel(TimestampMixin, Base):
    __tablename__ = "securities"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    dataset_id: Mapped[UUID] = mapped_column(
        Uuid,
        ForeignKey("datasets.id", ondelete="CASCADE"),
        index=True,
    )
    ticker: Mapped[str] = mapped_column(String, index=True)
    shortname: Mapped[str] = mapped_column(String)
    board_id: Mapped[str] = mapped_column(String)
    instrument_type: Mapped[InstrumentType] = mapped_column(
        Enum(InstrumentType, native_enum=False, values_callable=enum_values),
    )
    currency: Mapped[str] = mapped_column(String, default="RUB")
    lot_size: Mapped[int] = mapped_column(Integer)
    min_step: Mapped[Decimal] = mapped_column(Numeric(12, 6))
    decimals: Mapped[int] = mapped_column(Integer)
    is_tradable: Mapped[bool] = mapped_column(Boolean)
    rows_count: Mapped[int] = mapped_column(Integer)
    csv_filename: Mapped[str] = mapped_column(String)

    __table_args__ = (
        UniqueConstraint(
            "dataset_id",
            "ticker",
            "board_id",
            name="uq_securities_dataset_ticker_board",
        ),
    )

    dataset: Mapped["DatasetModel"] = relationship(back_populates="securities")
