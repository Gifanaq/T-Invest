import argparse
import asyncio
from datetime import date

from src.application.services.dataset_ingestion import FetchDatasetService
from src.core.config import get_settings
from src.core.logging import configure_logging
from src.domain.entities.dataset_ingestion import FetchDatasetRequest
from src.infrastructure.adapters.csv_dataset_writer import CsvDatasetWriter
from src.infrastructure.adapters.moex_iss_client import MoexIssClient
from src.infrastructure.adapters.repositories.dataset_ingestion_repository import (
    DatasetIngestionRepository,
)
from src.infrastructure.db.session import get_session_factory


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Download MOEX ISS data and register a dataset",
    )
    parser.add_argument("--tickers", nargs="+", default=["SBER"])
    parser.add_argument("--board", default="TQBR")
    parser.add_argument("--index-board", default="SNDX")
    parser.add_argument("--from", dest="date_from", required=True)
    parser.add_argument("--till", dest="date_till", required=True)
    parser.add_argument("--timeframe", type=int, default=60, choices=(1, 24, 60))
    parser.add_argument(
        "--include-index",
        action=argparse.BooleanOptionalAction,
        default=True,
    )
    parser.add_argument("--version")
    parser.add_argument("--name")
    return parser.parse_args()


async def run(args: argparse.Namespace) -> None:
    settings = get_settings()
    date_from = date.fromisoformat(args.date_from)
    date_till = date.fromisoformat(args.date_till)
    tickers = [ticker.upper() for ticker in args.tickers]
    version = (
        args.version
        or f"moex-{date_from.isoformat()}-{date_till.isoformat()}-{args.timeframe}"
    )
    instruments = [*tickers, "IMOEX"] if args.include_index else tickers
    name = args.name or f"MOEX ISS {','.join(instruments)}"

    market_data = MoexIssClient()
    try:
        async with (
            get_session_factory()() as session,
            session.begin(),
        ):
            service = FetchDatasetService(
                market_data=market_data,
                csv_writer=CsvDatasetWriter(str(settings.data_dir)),
                repository=DatasetIngestionRepository(session),
            )
            dataset_id = await service.execute(
                FetchDatasetRequest(
                    tickers=tickers,
                    board_id=args.board,
                    index_board_id=args.index_board,
                    date_from=date_from,
                    date_till=date_till,
                    timeframe=args.timeframe,
                    include_index=args.include_index,
                    version=version,
                    name=name,
                )
            )
    finally:
        market_data.close()
    print(f"Dataset registered: {dataset_id}")  # noqa: T201


def main() -> None:
    configure_logging()
    args = parse_args()
    asyncio.run(run(args))


if __name__ == "__main__":
    main()
