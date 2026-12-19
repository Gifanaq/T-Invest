import csv
import hashlib
from pathlib import Path
from uuid import UUID

from src.domain.entities.dataset_ingestion import StoredCsvFile
from src.domain.entities.market_data import Quote
from src.domain.interfaces.dataset_csv_writer import (
    DatasetCsvWriter as DatasetCsvWriterPort,
)


class CsvDatasetWriter(DatasetCsvWriterPort):
    def __init__(self, data_dir: str) -> None:
        self._data_dir = Path(data_dir)

    def prepare_dataset(self, dataset_id: UUID) -> str:
        dataset_directory = self._data_dir / "raw" / str(dataset_id)
        dataset_directory.mkdir(parents=True, exist_ok=True)
        return dataset_directory.as_posix()

    def write(
        self,
        dataset_id: UUID,
        ticker: str,
        quotes: list[Quote],
    ) -> StoredCsvFile:
        directory_path = Path(self.prepare_dataset(dataset_id))
        path = directory_path / f"{ticker}.csv"
        with path.open("w", encoding="utf-8", newline="") as output:
            writer = csv.writer(output)
            writer.writerow(
                ["begin", "end", "open", "close", "high", "low", "volume", "value"]
            )
            for quote in quotes:
                writer.writerow(
                    [
                        quote.begin.isoformat(),
                        quote.end.isoformat(),
                        str(quote.open),
                        str(quote.close),
                        str(quote.high),
                        str(quote.low),
                        # Пустая ячейка означает отсутствующее значение.
                        "" if quote.volume is None else str(quote.volume),
                        str(quote.value),
                    ]
                )
        checksum = hashlib.sha256(path.read_bytes()).hexdigest()
        return StoredCsvFile(
            storage_path=directory_path.as_posix(),
            csv_filename=path.name,
            checksum=checksum,
        )

    def checksum_dataset(self, dataset_id: UUID) -> str:
        digest = hashlib.sha256()
        dataset_directory = Path(self.prepare_dataset(dataset_id))
        for path in sorted(dataset_directory.glob("*.csv")):
            digest.update(path.name.encode("utf-8"))
            digest.update(path.read_bytes())
        return digest.hexdigest()
