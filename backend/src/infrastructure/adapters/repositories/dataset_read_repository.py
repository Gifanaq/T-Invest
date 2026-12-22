from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.infrastructure.db.models.dataset import DatasetModel
from src.infrastructure.db.models.security import SecurityModel


class SQLAlchemyDatasetReadRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_all(self) -> list[DatasetModel]:
        result = await self._session.scalars(
            select(DatasetModel)
            .options(selectinload(DatasetModel.securities))
            .order_by(DatasetModel.fetched_at.desc()),
        )
        return list(result.all())

    async def get_by_id(self, dataset_id: UUID) -> DatasetModel | None:
        return await self._session.scalar(
            select(DatasetModel)
            .options(selectinload(DatasetModel.securities))
            .where(DatasetModel.id == dataset_id),
        )

    async def list_securities(
        self,
        dataset_id: UUID | None,
        *,
        tradable_only: bool,
    ) -> list[SecurityModel]:
        statement = select(SecurityModel)
        if dataset_id is not None:
            statement = statement.where(SecurityModel.dataset_id == dataset_id)
        if tradable_only:
            statement = statement.where(SecurityModel.is_tradable.is_(True))

        result = await self._session.scalars(
            statement.order_by(SecurityModel.ticker.asc()),
        )
        return list(result.all())
