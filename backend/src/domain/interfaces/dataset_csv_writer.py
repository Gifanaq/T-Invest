from abc import ABC, abstractmethod
from uuid import UUID

from src.domain.entities.dataset_ingestion import StoredCsvFile
from src.domain.entities.market_data import Quote


class DatasetCsvWriter(ABC):
    @abstractmethod
    def prepare_dataset(self, dataset_id: UUID) -> str:
        pass

    @abstractmethod
    def write(
        self,
        dataset_id: UUID,
        ticker: str,
        quotes: list[Quote],
    ) -> StoredCsvFile:
        pass

    @abstractmethod
    def checksum_dataset(self, dataset_id: UUID) -> str:
        pass
