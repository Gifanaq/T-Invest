import csv
from bisect import bisect_right
from collections.abc import Iterator, Sequence
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

from src.core.exceptions import (
    ErrorMessage,
    InvalidMarketDataError,
    MarketDataFileNotFoundError,
    PITViolationError,
)
from src.domain.entities.trading import Candle
from src.domain.interfaces.pit_data import PITDataProvider

REQUIRED_CSV_COLUMNS = frozenset(
    {"begin", "end", "open", "close", "high", "low", "volume", "value"},
)


def validate_dataset_files(
    storage_path: str | Path,
    csv_filenames: Sequence[str],
    base_dir: Path | None = None,
) -> Path:
    if not csv_filenames:
        raise MarketDataFileNotFoundError(ErrorMessage.DATASET_FILES_EMPTY)

    normalized_path = Path(str(storage_path).replace("\\", "/"))
    if not normalized_path.is_absolute() and base_dir is not None:
        normalized_base_dir = Path(str(base_dir).replace("\\", "/"))
        normalized_path = normalized_base_dir / normalized_path
    dataset_path = normalized_path.resolve()

    if not dataset_path.exists() or not dataset_path.is_dir():
        raise MarketDataFileNotFoundError(
            ErrorMessage.DATASET_DIRECTORY_NOT_FOUND.format(path=dataset_path),
        )

    for filename in csv_filenames:
        csv_path = dataset_path / filename.replace("\\", "/")
        if not csv_path.exists() or not csv_path.is_file():
            raise MarketDataFileNotFoundError(
                ErrorMessage.DATASET_FILE_NOT_FOUND.format(path=csv_path),
            )
    return dataset_path


def _normalize_timestamp(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise InvalidMarketDataError(
            ErrorMessage.PIT_TIMESTAMP_NOT_TIMEZONE_AWARE,
        )
    return value.astimezone(UTC)


def _parse_timestamp(value: str | None, column: str, csv_path: Path) -> datetime:
    if value is None or not value:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail=column,
            ),
        )
    try:
        timestamp = datetime.fromisoformat(value)
    except ValueError as exc:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail=f"{column}={value!r}",
            ),
        ) from exc
    if timestamp.tzinfo is None or timestamp.utcoffset() is None:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_TIMESTAMP_NOT_TIMEZONE_AWARE.format(path=csv_path),
        )
    return timestamp.astimezone(UTC)


def _parse_decimal(value: str | None, column: str, csv_path: Path) -> Decimal:
    if value is None or not value:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail=column,
            ),
        )
    try:
        decimal_value = Decimal(value)
    except InvalidOperation as exc:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail=f"{column}={value!r}",
            ),
        ) from exc
    if not decimal_value.is_finite():
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail=f"{column}={value!r}",
            ),
        )
    return decimal_value


def _read_csv_file(csv_path: Path) -> list[Candle]:
    candles: list[Candle] = []
    try:
        with csv_path.open(encoding="utf-8", newline="") as source:
            reader = csv.DictReader(source)
            if reader.fieldnames is None:
                raise InvalidMarketDataError(
                    ErrorMessage.CSV_FILE_EMPTY.format(path=csv_path),
                )
            missing_columns = REQUIRED_CSV_COLUMNS.difference(reader.fieldnames)
            if missing_columns:
                missing = ", ".join(sorted(missing_columns))
                raise InvalidMarketDataError(
                    ErrorMessage.CSV_REQUIRED_COLUMNS_MISSING.format(
                        path=csv_path,
                        columns=missing,
                    ),
                )

            for row in reader:
                begin = _parse_timestamp(row.get("begin"), "begin", csv_path)
                end = _parse_timestamp(row.get("end"), "end", csv_path)
                volume_value = row.get("volume")
                volume = (
                    None
                    if volume_value == ""
                    else _parse_decimal(volume_value, "volume", csv_path)
                )
                candles.append(
                    Candle(
                        ticker=csv_path.stem,
                        begin=begin,
                        end=end,
                        open=_parse_decimal(row.get("open"), "open", csv_path),
                        close=_parse_decimal(row.get("close"), "close", csv_path),
                        high=_parse_decimal(row.get("high"), "high", csv_path),
                        low=_parse_decimal(row.get("low"), "low", csv_path),
                        volume=volume,
                        value=_parse_decimal(row.get("value"), "value", csv_path),
                    ),
                )
    except csv.Error as exc:
        raise InvalidMarketDataError(
            ErrorMessage.CSV_ROW_INVALID.format(
                path=csv_path,
                detail="invalid CSV syntax",
            ),
        ) from exc

    return candles


class PITDataStreamer(PITDataProvider):
    def __init__(
        self,
        candles: Sequence[Candle],
        period_start: datetime | None = None,
        period_end: datetime | None = None,
        step_tickers: Sequence[str] | None = None,
    ) -> None:
        self.current_time: datetime | None = None
        self._period_start = (
            None if period_start is None else _normalize_timestamp(period_start)
        )
        self._period_end = (
            None if period_end is None else _normalize_timestamp(period_end)
        )
        if (
            self._period_start is not None
            and self._period_end is not None
            and self._period_start > self._period_end
        ):
            raise InvalidMarketDataError(ErrorMessage.PIT_PERIOD_START_AFTER_END)

        grouped_bars: dict[str, list[Candle]] = {}
        for candle in candles:
            begin = _normalize_timestamp(candle.begin)
            end = _normalize_timestamp(candle.end)
            normalized_candle = Candle(
                ticker=candle.ticker,
                begin=begin,
                end=end,
                open=candle.open,
                close=candle.close,
                high=candle.high,
                low=candle.low,
                volume=candle.volume,
                value=candle.value,
            )
            grouped_bars.setdefault(candle.ticker, []).append(normalized_candle)

        self._bars_by_ticker: dict[str, tuple[Candle, ...]] = {}
        self._ends_by_ticker: dict[str, tuple[datetime, ...]] = {}
        for ticker, ticker_bars in grouped_bars.items():
            ticker_bars.sort(key=lambda candle: candle.end)
            ends = tuple(candle.end for candle in ticker_bars)
            if len(ends) != len(set(ends)):
                raise InvalidMarketDataError(
                    ErrorMessage.DUPLICATE_CANDLE_END.format(ticker=ticker),
                )
            self._bars_by_ticker[ticker] = tuple(ticker_bars)
            self._ends_by_ticker[ticker] = ends

        if step_tickers is None:
            selected_tickers = tuple(self._bars_by_ticker)
        else:
            selected_tickers = tuple(step_tickers)
        step_times = {
            end
            for ticker in selected_tickers
            for end in self._ends_by_ticker.get(ticker, ())
            if (self._period_start is None or end >= self._period_start)
            and (self._period_end is None or end <= self._period_end)
        }
        self._step_times = tuple(sorted(step_times))

    @classmethod
    def from_csv_files(
        cls,
        storage_path: str | Path,
        csv_filenames: Sequence[str],
        base_dir: Path | None = None,
        period_start: datetime | None = None,
        period_end: datetime | None = None,
        step_tickers: Sequence[str] | None = None,
    ) -> "PITDataStreamer":
        dataset_path = validate_dataset_files(storage_path, csv_filenames, base_dir)
        candles = [
            candle
            for filename in csv_filenames
            for candle in _read_csv_file(dataset_path / filename)
        ]
        return cls(
            candles,
            period_start=period_start,
            period_end=period_end,
            step_tickers=step_tickers,
        )

    def __iter__(self) -> Iterator[datetime]:
        self.current_time = None
        return self._iterate_times()

    def _iterate_times(self) -> Iterator[datetime]:
        for current_time in self._step_times:
            self.current_time = current_time
            yield current_time

    def _effective_time(self, as_of: datetime | None) -> datetime:
        if self.current_time is None:
            raise InvalidMarketDataError(ErrorMessage.PIT_CURRENT_TIME_NOT_SET)
        if as_of is None:
            return self.current_time
        effective_time = _normalize_timestamp(as_of)
        if effective_time > self.current_time:
            raise PITViolationError(ErrorMessage.PIT_AS_OF_AFTER_CURRENT_TIME)
        return effective_time

    def get_bars(
        self,
        ticker: str,
        limit: int | None = None,
        as_of: datetime | None = None,
    ) -> Sequence[Candle]:
        if limit is not None and limit < 0:
            raise InvalidMarketDataError(ErrorMessage.BAR_LIMIT_NEGATIVE)
        effective_time = self._effective_time(as_of)
        bars = self._bars_by_ticker.get(ticker, ())
        end_index = bisect_right(
            self._ends_by_ticker.get(ticker, ()),
            effective_time,
        )
        if limit is None:
            return bars[:end_index]
        if limit == 0:
            return ()
        return bars[max(0, end_index - limit) : end_index]

    def get_latest_bar(
        self,
        ticker: str,
        as_of: datetime | None = None,
    ) -> Candle | None:
        effective_time = self._effective_time(as_of)
        end_index = bisect_right(
            self._ends_by_ticker.get(ticker, ()),
            effective_time,
        )
        if end_index == 0:
            return None
        return self._bars_by_ticker[ticker][end_index - 1]
