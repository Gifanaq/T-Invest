from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Credentials(BaseModel):
    login: str = Field(
        min_length=3,
        max_length=50,
        pattern=r"^[a-z0-9_.-]+$",
    )
    password: str = Field(min_length=8, max_length=128)

    @field_validator("login", mode="before")
    @classmethod
    def normalize_login(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class AuthResponse(BaseModel):
    user_id: UUID
    login: str
    access_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    login: str
