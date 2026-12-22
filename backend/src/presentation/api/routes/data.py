from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from src.core.composition import get_dataset_read_repository
from src.infrastructure.adapters.repositories.dataset_read_repository import (
    SQLAlchemyDatasetReadRepository,
)
from src.presentation.api.dependencies.auth import get_current_user_id
from src.presentation.api.schemas.responses import DatasetResponse, SecurityResponse

router = APIRouter(tags=["data"])


@router.get("/datasets")
async def list_datasets(
    _user_id: Annotated[UUID, Depends(get_current_user_id)],
    repository: Annotated[
        SQLAlchemyDatasetReadRepository,
        Depends(get_dataset_read_repository),
    ],
) -> list[DatasetResponse]:
    datasets = await repository.list_all()
    return [DatasetResponse.model_validate(dataset) for dataset in datasets]


@router.get("/securities")
async def list_securities(
    _user_id: Annotated[UUID, Depends(get_current_user_id)],
    repository: Annotated[
        SQLAlchemyDatasetReadRepository,
        Depends(get_dataset_read_repository),
    ],
    *,
    dataset_id: Annotated[UUID | None, Query()] = None,
    tradable_only: Annotated[bool, Query()] = False,
) -> list[SecurityResponse]:
    securities = await repository.list_securities(
        dataset_id,
        tradable_only=tradable_only,
    )
    return [SecurityResponse.model_validate(security) for security in securities]
