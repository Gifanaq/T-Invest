from abc import ABC, abstractmethod
from datetime import datetime

from src.domain.entities.refresh_token import RefreshToken


class RefreshTokenRepository(ABC):
    @abstractmethod
    async def get_by_hash(self, token_hash: str) -> RefreshToken | None:
        raise NotImplementedError

    @abstractmethod
    async def add(self, token: RefreshToken) -> None:
        raise NotImplementedError

    @abstractmethod
    async def revoke_if_active(self, token_hash: str, revoked_at: datetime) -> bool:
        raise NotImplementedError
