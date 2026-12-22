from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Query, status

from src.application.services.backtest_service import BacktestService
from src.core.composition import get_backtest_service
from src.domain.entities.enums import StrategyName
from src.presentation.api.dependencies.auth import get_current_user_id
from src.presentation.api.schemas.requests import BacktestRunRequest
from src.presentation.api.schemas.responses import (
    BacktestRunCreatedResponse,
    RunDetailResponse,
    RunSummaryResponse,
)

router = APIRouter(tags=["runs"])


@router.post("/runs", status_code=status.HTTP_202_ACCEPTED)
async def create_run(
    payload: BacktestRunRequest,
    background_tasks: BackgroundTasks,
    user_id: Annotated[UUID, Depends(get_current_user_id)],
    service: Annotated[BacktestService, Depends(get_backtest_service)],
) -> BacktestRunCreatedResponse:
    run = await service.create_run(user_id, payload)
    background_tasks.add_task(service.execute_run_in_background, run.id)
    return BacktestRunCreatedResponse.model_validate(run)


@router.get("/runs")
async def list_runs(
    user_id: Annotated[UUID, Depends(get_current_user_id)],
    service: Annotated[BacktestService, Depends(get_backtest_service)],
    strategy_name: StrategyName | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[RunSummaryResponse]:
    runs = await service.list_runs(
        user_id,
        strategy_name=strategy_name,
        limit=limit,
        offset=offset,
    )
    return [RunSummaryResponse.model_validate(run) for run in runs]


@router.get("/runs/{run_id}")
async def get_run(
    run_id: UUID,
    user_id: Annotated[UUID, Depends(get_current_user_id)],
    service: Annotated[BacktestService, Depends(get_backtest_service)],
) -> RunSummaryResponse:
    run = await service.get_run_summary(run_id, user_id)
    return RunSummaryResponse.model_validate(run)


@router.get("/runs/{run_id}/result")
async def get_run_result(
    run_id: UUID,
    user_id: Annotated[UUID, Depends(get_current_user_id)],
    service: Annotated[BacktestService, Depends(get_backtest_service)],
) -> RunDetailResponse:
    run = await service.get_run_detail(run_id, user_id)
    return RunDetailResponse.model_validate(run)
