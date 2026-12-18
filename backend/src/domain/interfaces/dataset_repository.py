from abc import ABC, abstractmethod

from src.domain.entities.dataset_ingestion import (
    DatasetRegistration,
    SecurityRegistration,
)


class DatasetRepository(ABC):
    @abstractmethod
    async def register(
        self,
        dataset: DatasetRegistration,
        securities: list[SecurityRegistration],
    ) -> None:
        pass
