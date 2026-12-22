from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.application.services.auth_service import AuthService
from src.application.services.backtest_service import BacktestService
from src.core.config import Settings, get_settings
from src.domain.interfaces.security.password_hasher import PasswordHasher
from src.domain.interfaces.security.token_service import TokenService
from src.infrastructure.adapters.repositories.dataset_read_repository import (
    SQLAlchemyDatasetReadRepository,
)
from src.infrastructure.adapters.repositories.refresh_token_repository import (
    SQLAlchemyRefreshTokenRepository,
)
from src.infrastructure.adapters.repositories.run_repository import (
    SQLAlchemyRunRepository,
)
from src.infrastructure.adapters.repositories.user_repository import (
    SQLAlchemyUserRepository,
)
from src.infrastructure.adapters.security.jwt_service import JWTService
from src.infrastructure.adapters.security.password_hasher import Pbkdf2PasswordHasher
from src.infrastructure.db.session import get_db_session, get_session_factory


async def get_token_service(
    settings: Annotated[Settings, Depends(get_settings)],
) -> TokenService:
    return JWTService(
        access_secret=settings.access_secret.get_secret_value(),
        refresh_secret=settings.refresh_secret.get_secret_value(),
        access_ttl_minutes=settings.access_ttl_minutes,
        refresh_ttl_days=settings.refresh_ttl_days,
    )


async def get_password_hasher() -> PasswordHasher:
    return Pbkdf2PasswordHasher()


async def get_auth_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
    token_service: Annotated[TokenService, Depends(get_token_service)],
    password_hasher: Annotated[PasswordHasher, Depends(get_password_hasher)],
) -> AuthService:
    return AuthService(
        users=SQLAlchemyUserRepository(session),
        refresh_tokens=SQLAlchemyRefreshTokenRepository(session),
        password_hasher=password_hasher,
        token_service=token_service,
    )


async def get_dataset_read_repository(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> SQLAlchemyDatasetReadRepository:
    return SQLAlchemyDatasetReadRepository(session)


async def get_backtest_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> BacktestService:
    return BacktestService(
        datasets=SQLAlchemyDatasetReadRepository(session),
        runs=SQLAlchemyRunRepository(session),
        session_factory=get_session_factory(),
        code_version=settings.app_version,
    )
