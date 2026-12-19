from sqlalchemy.ext.asyncio import AsyncSession

from src.domain.entities.dataset_ingestion import (
    DatasetRegistration,
    SecurityRegistration,
)
from src.domain.entities.enums import DatasetStatus, DataSource
from src.domain.interfaces.dataset_repository import DatasetRepository
from src.infrastructure.db.models.dataset import DatasetModel
from src.infrastructure.db.models.security import SecurityModel


class DatasetIngestionRepository(DatasetRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def register(
        self,
        dataset: DatasetRegistration,
        securities: list[SecurityRegistration],
    ) -> None:
        self._session.add(
            DatasetModel(
                id=dataset.id,
                version=dataset.version,
                name=dataset.name,
                source=DataSource.MOEX_ISS,
                timeframe=str(dataset.timeframe),
                storage_path=dataset.storage_path,
                period_start=dataset.period_start,
                period_end=dataset.period_end,
                fetched_at=dataset.fetched_at,
                securities_count=dataset.securities_count,
                rows_count=dataset.rows_count,
                checksum=dataset.checksum,
                status=DatasetStatus.READY,
                error_message=None,
            )
        )
        self._session.add_all(
            [
                SecurityModel(
                    dataset_id=dataset.id,
                    ticker=security.ticker,
                    shortname=security.shortname,
                    board_id=security.board_id,
                    instrument_type=security.instrument_type,
                    currency=security.currency,
                    lot_size=security.lot_size,
                    min_step=security.min_step,
                    decimals=security.decimals,
                    is_tradable=security.is_tradable,
                    rows_count=security.rows_count,
                    csv_filename=security.csv_filename,
                )
                for security in securities
            ]
        )
