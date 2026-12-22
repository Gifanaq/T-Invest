import asyncio
import logging
from datetime import UTC, datetime, time
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from src.application.schemas.metrics import RunMetricsSchema
from src.application.schemas.passport import SimulationPassportSchema
from src.application.services.backtest_runner import (
    BacktestSimulationInput,
    execute_backtest_simulation,
)
from src.application.services.execution import InstrumentConstraints
from src.core.exceptions import (
    AppError,
    ConflictError,
    ErrorMessage,
    InvalidInputError,
    NotFoundError,
)
from src.domain.entities.enums import DatasetStatus, RunStatus, StrategyName
from src.infrastructure.adapters.repositories.dataset_read_repository import (
    SQLAlchemyDatasetReadRepository,
)
from src.infrastructure.adapters.repositories.run_repository import (
    SQLAlchemyRunRepository,
)
from src.infrastructure.db.models.run import RunModel
from src.presentation.api.schemas.requests import (
    BENCHMARK_TICKER,
    BacktestRunRequest,
)

logger = logging.getLogger(__name__)


class BacktestService:
    def __init__(
        self,
        datasets: SQLAlchemyDatasetReadRepository,
        runs: SQLAlchemyRunRepository,
        session_factory: async_sessionmaker[AsyncSession],
        code_version: str,
    ) -> None:
        self._datasets = datasets
        self._runs = runs
        self._session_factory = session_factory
        self._code_version = code_version

    async def create_run(self, user_id: UUID, request: BacktestRunRequest) -> RunModel:
        async with self._session_factory() as session, session.begin():
            datasets = SQLAlchemyDatasetReadRepository(session)
            runs = SQLAlchemyRunRepository(session)
            dataset = await datasets.get_by_id(request.dataset_id)
            if dataset is None:
                raise NotFoundError(ErrorMessage.DATASET_NOT_FOUND)
            if dataset.status is not DatasetStatus.READY:
                raise ConflictError(ErrorMessage.DATASET_NOT_READY)

            securities_by_ticker = {
                security.ticker: security for security in dataset.securities
            }
            for ticker in request.tickers:
                security = securities_by_ticker.get(ticker)
                if security is None:
                    raise InvalidInputError(ErrorMessage.TICKER_NOT_IN_DATASET)
                if not security.is_tradable:
                    raise InvalidInputError(ErrorMessage.TICKER_NOT_TRADABLE)

            passport = SimulationPassportSchema(
                dataset_id=dataset.id,
                dataset_version=dataset.version,
                tickers=request.tickers,
                benchmark_ticker=BENCHMARK_TICKER,
                period_start=request.period_start,
                period_end=request.period_end,
                initial_capital=request.initial_capital,
                seed=request.seed,
                code_version=self._code_version,
                strategy=request.strategy,
                execution_costs=request.execution_costs,
                stress_scenario=request.stress_scenario,
            )
            run = RunModel(
                user_id=user_id,
                dataset_id=dataset.id,
                dataset_version=dataset.version,
                status=RunStatus.PENDING,
                progress=0,
                strategy_name=request.strategy.name,
                tickers=request.tickers,
                benchmark_ticker=BENCHMARK_TICKER,
                period_start=datetime.combine(
                    request.period_start,
                    time.min,
                    tzinfo=UTC,
                ),
                period_end=datetime.combine(
                    request.period_end,
                    time.max,
                    tzinfo=UTC,
                ),
                initial_capital=request.initial_capital,
                seed=request.seed,
                code_version=self._code_version,
                passport_config=passport.model_dump(mode="json"),
            )
            return await runs.create(run)

    async def list_runs(
        self,
        user_id: UUID,
        *,
        strategy_name: StrategyName | None,
        limit: int,
        offset: int,
    ) -> list[RunModel]:
        return await self._runs.list_for_user(
            user_id,
            strategy_name=strategy_name,
            limit=limit,
            offset=offset,
        )

    async def get_run_summary(self, run_id: UUID, user_id: UUID) -> RunModel:
        run = await self._runs.get_summary_by_id_for_user(run_id, user_id)
        if run is None:
            raise NotFoundError(ErrorMessage.RUN_NOT_FOUND)
        return run

    async def get_run_detail(self, run_id: UUID, user_id: UUID) -> RunModel:
        run = await self._runs.get_by_id_for_user(run_id, user_id)
        if run is None:
            raise NotFoundError(ErrorMessage.RUN_NOT_FOUND)
        return run

    async def _prepare_simulation_input(
        self,
        run_id: UUID,
    ) -> BacktestSimulationInput:
        async with self._session_factory() as session, session.begin():
            runs = SQLAlchemyRunRepository(session)
            datasets = SQLAlchemyDatasetReadRepository(session)
            run = await runs.get_by_id(run_id)
            if run is None:
                raise NotFoundError(ErrorMessage.RUN_NOT_FOUND)
            dataset = await datasets.get_by_id(run.dataset_id)
            if dataset is None:
                raise NotFoundError(ErrorMessage.DATASET_NOT_FOUND)
            if dataset.status is not DatasetStatus.READY:
                raise ConflictError(ErrorMessage.DATASET_NOT_READY)

            passport = SimulationPassportSchema.model_validate(run.passport_config)
            securities_by_ticker = {
                security.ticker: security for security in dataset.securities
            }
            constraints: dict[str, InstrumentConstraints] = {}
            csv_filenames: list[str] = []
            for ticker in passport.tickers:
                security = securities_by_ticker.get(ticker)
                if security is None:
                    raise InvalidInputError(ErrorMessage.TICKER_NOT_IN_DATASET)
                if not security.is_tradable:
                    raise InvalidInputError(ErrorMessage.TICKER_NOT_TRADABLE)
                constraints[ticker] = InstrumentConstraints(
                    ticker=ticker,
                    lot_size=security.lot_size,
                    min_step=security.min_step,
                )
                csv_filenames.append(security.csv_filename)

            benchmark_security = securities_by_ticker.get(passport.benchmark_ticker)
            if benchmark_security is not None:
                csv_filenames.append(benchmark_security.csv_filename)

            await runs.mark_running(
                run_id,
                started_at=datetime.now(UTC),
                progress=10,
            )
            return BacktestSimulationInput(
                storage_path=dataset.storage_path,
                csv_filenames=tuple(dict.fromkeys(csv_filenames)),
                has_benchmark=benchmark_security is not None,
                constraints=constraints,
                passport=passport,
            )

    async def _mark_failed(
        self,
        run_id: UUID,
        *,
        error_code: str,
        error_message: str,
    ) -> None:
        async with self._session_factory() as session, session.begin():
            await SQLAlchemyRunRepository(session).mark_failed(
                run_id,
                error_code=error_code,
                error_message=error_message,
                finished_at=datetime.now(UTC),
            )

    async def _mark_completed(
        self,
        run_id: UUID,
        result_metrics: RunMetricsSchema,
        report_data: dict[str, object],
    ) -> None:
        async with self._session_factory() as session, session.begin():
            await SQLAlchemyRunRepository(session).mark_completed(
                run_id,
                metrics=result_metrics,
                report_data=report_data,
                finished_at=datetime.now(UTC),
            )

    async def execute_run_in_background(self, run_id: UUID) -> None:
        try:
            simulation_input = await self._prepare_simulation_input(run_id)
            result = await asyncio.to_thread(
                execute_backtest_simulation,
                simulation_input,
            )
        except AppError as error:
            await self._mark_failed(
                run_id,
                error_code=error.error_code,
                error_message=error.message,
            )
        except Exception:
            logger.exception("Backtest run %s failed unexpectedly", run_id)
            await self._mark_failed(
                run_id,
                error_code="INTERNAL_ERROR",
                error_message=str(ErrorMessage.INTERNAL_SIMULATION_ERROR),
            )
        else:
            await self._mark_completed(
                run_id,
                result.metrics,
                result.report_data.model_dump(mode="json"),
            )
