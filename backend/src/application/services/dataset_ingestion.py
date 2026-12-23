from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID, uuid4

from src.domain.entities.dataset_ingestion import (
    DatasetRegistration,
    FetchDatasetRequest,
    SecurityRegistration,
)
from src.domain.entities.enums import InstrumentType
from src.domain.interfaces.dataset_csv_writer import DatasetCsvWriter
from src.domain.interfaces.dataset_repository import DatasetRepository
from src.domain.interfaces.market_data_client import MarketDataClient


class FetchDatasetService:
    def __init__(
        self,
        market_data: MarketDataClient,
        csv_writer: DatasetCsvWriter,
        repository: DatasetRepository,
    ) -> None:
        self._market_data = market_data
        self._csv_writer = csv_writer
        self._repository = repository

    async def execute(self, request: FetchDatasetRequest) -> UUID:
        tickers = request.tickers
        board_id = request.board_id
        index_board_id = request.index_board_id
        date_from = request.date_from
        date_till = request.date_till
        timeframe = request.timeframe
        include_index = request.include_index
        dataset_id = uuid4()
        dataset_dir = self._csv_writer.prepare_dataset(dataset_id)
        securities: list[SecurityRegistration] = []

        for ticker in tickers:
            # Текущий короткий CLI-процесс намеренно выполняет синхронные
            # вызовы последовательно: запросы ограничены Rate Limiter,
            # поэтому разбивка на потоки для ручного запуска не требуется.
            spec = self._market_data.get_instrument_spec(ticker, board_id)
            quotes = self._market_data.get_candles(
                ticker,
                board_id,
                date_from,
                date_till,
                timeframe,
            )
            stored_csv = self._csv_writer.write(dataset_id, ticker, quotes)
            securities.append(
                SecurityRegistration(
                    ticker=ticker,
                    shortname=spec.shortname,
                    board_id=board_id,
                    instrument_type=InstrumentType.SHARE,
                    currency=spec.currency,
                    lot_size=spec.lot_size,
                    min_step=spec.min_step,
                    decimals=spec.decimals,
                    is_tradable=spec.is_tradable,
                    rows_count=len(quotes),
                    csv_filename=stored_csv.csv_filename,
                )
            )

        if include_index:
            quotes = self._market_data.get_index_history(
                "IMOEX",
                index_board_id,
                date_from,
                date_till,
                interval=timeframe,
            )
            stored_csv = self._csv_writer.write(dataset_id, "IMOEX", quotes)
            securities.append(
                SecurityRegistration(
                    ticker="IMOEX",
                    shortname="Индекс МосБиржи",
                    board_id=index_board_id,
                    instrument_type=InstrumentType.INDEX,
                    currency="RUB",
                    lot_size=1,
                    min_step=Decimal("0.01"),
                    decimals=2,
                    is_tradable=False,
                    rows_count=len(quotes),
                    csv_filename=stored_csv.csv_filename,
                )
            )

        checksum = self._csv_writer.checksum_dataset(dataset_id)
        period_start = datetime.combine(date_from, datetime.min.time(), tzinfo=UTC)
        period_end = datetime.combine(date_till, datetime.max.time(), tzinfo=UTC)
        fetched_at = datetime.now(UTC)
        rows_count = sum(security.rows_count for security in securities)
        await self._repository.register(
            DatasetRegistration(
                id=dataset_id,
                version=request.version,
                name=request.name,
                timeframe=timeframe,
                storage_path=dataset_dir,
                period_start=period_start,
                period_end=period_end,
                fetched_at=fetched_at,
                securities_count=len(securities),
                rows_count=rows_count,
                checksum=checksum,
            ),
            securities,
        )
        return dataset_id
