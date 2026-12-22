from datetime import datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import defer

from src.application.schemas.metrics import RunMetricsSchema
from src.domain.entities.enums import RunStatus, StrategyName
from src.infrastructure.db.models.run import RunModel


class SQLAlchemyRunRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(self, run: RunModel) -> RunModel:
        self._session.add(run)
        await self._session.flush()
        return run

    async def get_by_id(self, run_id: UUID) -> RunModel | None:
        return await self._session.get(RunModel, run_id)

    async def get_by_id_for_user(
        self,
        run_id: UUID,
        user_id: UUID,
    ) -> RunModel | None:
        return await self._session.scalar(
            select(RunModel).where(
                RunModel.id == run_id,
                RunModel.user_id == user_id,
            ),
        )

    async def get_summary_by_id_for_user(
        self,
        run_id: UUID,
        user_id: UUID,
    ) -> RunModel | None:
        return await self._session.scalar(
            select(RunModel)
            .options(defer(RunModel.report_data))
            .where(
                RunModel.id == run_id,
                RunModel.user_id == user_id,
            ),
        )

    async def list_for_user(
        self,
        user_id: UUID,
        *,
        strategy_name: StrategyName | None,
        limit: int,
        offset: int,
    ) -> list[RunModel]:
        statement = (
            select(RunModel)
            .options(defer(RunModel.report_data))
            .where(RunModel.user_id == user_id)
        )
        if strategy_name is not None:
            statement = statement.where(RunModel.strategy_name == strategy_name)

        result = await self._session.scalars(
            statement.order_by(RunModel.created_at.desc()).limit(limit).offset(offset),
        )
        return list(result.all())

    async def mark_running(
        self,
        run_id: UUID,
        *,
        started_at: datetime,
        progress: int,
    ) -> None:
        await self._session.execute(
            update(RunModel)
            .where(RunModel.id == run_id)
            .values(
                status=RunStatus.RUNNING,
                started_at=started_at,
                progress=progress,
            ),
        )

    async def update_progress(self, run_id: UUID, progress: int) -> None:
        await self._session.execute(
            update(RunModel).where(RunModel.id == run_id).values(progress=progress),
        )

    async def mark_completed(
        self,
        run_id: UUID,
        *,
        metrics: RunMetricsSchema,
        report_data: dict[str, object],
        finished_at: datetime,
    ) -> None:
        await self._session.execute(
            update(RunModel)
            .where(RunModel.id == run_id)
            .values(
                status=RunStatus.COMPLETED,
                progress=100,
                finished_at=finished_at,
                total_return_pct=metrics.total_return_pct,
                max_drawdown_pct=metrics.max_drawdown_pct,
                turnover=metrics.turnover,
                max_concentration_pct=metrics.max_concentration_pct,
                total_costs=metrics.total_costs,
                final_equity=metrics.final_equity,
                cagr_pct=metrics.cagr_pct,
                sharpe_ratio=metrics.sharpe_ratio,
                win_rate_pct=metrics.win_rate_pct,
                trades_count=metrics.trades_count,
                report_data=report_data,
            ),
        )

    async def mark_failed(
        self,
        run_id: UUID,
        *,
        error_code: str,
        error_message: str,
        finished_at: datetime,
    ) -> None:
        await self._session.execute(
            update(RunModel)
            .where(RunModel.id == run_id)
            .values(
                status=RunStatus.FAILED,
                error_code=error_code,
                error_message=error_message,
                finished_at=finished_at,
            ),
        )
