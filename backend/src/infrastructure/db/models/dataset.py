from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.domain.entities.enums import DatasetStatus, DataSource
from src.infrastructure.db.models.base import Base, TimestampMixin, enum_values

if TYPE_CHECKING:
    from src.infrastructure.db.models.run import RunModel
    from src.infrastructure.db.models.security import SecurityModel


class DatasetModel(TimestampMixin, Base):
    __tablename__ = "datasets"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    version: Mapped[str] = mapped_column(String, unique=True, index=True)
    name: Mapped[str] = mapped_column(String)
    source: Mapped[DataSource] = mapped_column(
        Enum(DataSource, native_enum=False, values_callable=enum_values),
    )
    timeframe: Mapped[str] = mapped_column(String)
    storage_path: Mapped[str] = mapped_column(String)
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    securities_count: Mapped[int]
    rows_count: Mapped[int]
    checksum: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[DatasetStatus] = mapped_column(
        Enum(DatasetStatus, native_enum=False, values_callable=enum_values),
    )
    error_message: Mapped[str | None] = mapped_column(String, nullable=True)

    securities: Mapped[list["SecurityModel"]] = relationship(
        back_populates="dataset",
        cascade="all, delete-orphan",
    )
    runs: Mapped[list["RunModel"]] = relationship(back_populates="dataset")
