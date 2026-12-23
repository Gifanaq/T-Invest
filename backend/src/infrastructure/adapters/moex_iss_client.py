import logging
import time
from datetime import date, datetime
from datetime import time as datetime_time
from decimal import Decimal, InvalidOperation
from typing import Any
from zoneinfo import ZoneInfo

import httpx

from src.core.exceptions import MoexIssError
from src.domain.entities.market_data import InstrumentSpec, Quote
from src.domain.interfaces.market_data_client import MarketDataClient

# ruff: noqa: EM101, EM102, TRY003, PERF401, DTZ007

logger = logging.getLogger(__name__)
MOSCOW = ZoneInfo("Europe/Moscow")
UTC = ZoneInfo("UTC")
DAILY_INTERVAL = 24


class MoexIssClient(MarketDataClient):
    def __init__(
        self,
        timeout_seconds: float = 30.0,
        requests_per_minute: int = 100,
        base_url: str = "https://iss.moex.com/iss",
    ) -> None:
        self._timeout = timeout_seconds
        self._min_interval = 60.0 / requests_per_minute
        self._base_url = base_url.rstrip("/")
        self._last_request_at: float | None = None
        # Временное локальное решение для CLI: проверка сертификатов отключена
        # по явному решению пользователя. Это снижает защиту от подмены ответа.
        self._http = httpx.Client(
            timeout=timeout_seconds,
            verify=False,  # noqa: S501
        )

    def close(self) -> None:
        self._http.close()

    def _wait_for_rate_limit(self) -> None:
        if self._last_request_at is not None:
            remaining = self._min_interval - (time.monotonic() - self._last_request_at)
            if remaining > 0:
                time.sleep(remaining)

    def _get(
        self,
        url: str,
        params: dict[str, str | int | float | bool | None],
    ) -> dict[str, Any]:
        self._wait_for_rate_limit()
        self._last_request_at = time.monotonic()
        try:
            response = self._http.get(url, params=params)
            response.raise_for_status()
            payload = response.json()
        except httpx.TimeoutException as exc:
            raise MoexIssError(f"MOEX ISS timeout: {exc}") from exc
        except httpx.HTTPError as exc:
            raise MoexIssError(f"MOEX ISS network or HTTP error: {exc}") from exc
        except ValueError as exc:
            raise MoexIssError("MOEX ISS returned invalid JSON") from exc
        if not isinstance(payload, dict):
            raise MoexIssError("MOEX ISS returned a non-object response")
        return payload

    @staticmethod
    def _rows(payload: dict[str, Any], block_name: str) -> list[dict[str, object]]:
        block = payload.get(block_name)
        if not isinstance(block, dict):
            return []
        columns = block.get("columns")
        data = block.get("data")
        if not isinstance(columns, list) or not isinstance(data, list):
            return []
        rows: list[dict[str, object]] = []
        for raw_row in data:
            if isinstance(raw_row, list):
                rows.append(dict(zip(columns, raw_row, strict=False)))
        return rows

    @staticmethod
    def _cursor(payload: dict[str, Any], block_name: str) -> dict[str, object] | None:
        block = payload.get(f"{block_name}.cursor")
        if not isinstance(block, dict):
            return None
        columns = block.get("columns")
        data = block.get("data")
        if not isinstance(columns, list) or not isinstance(data, list) or not data:
            return None
        first_row = data[0]
        if not isinstance(first_row, list):
            return None
        return dict(zip(columns, first_row, strict=False))

    def get_instrument_spec(self, ticker: str, board_id: str) -> InstrumentSpec:
        url = (
            f"{self._base_url}/engines/stock/markets/shares/boards/"
            f"{board_id}/securities/{ticker}.json"
        )
        payload = self._get(url, {})
        rows = self._rows(payload, "securities")
        if not rows:
            raise MoexIssError(f"Instrument specification is missing for {ticker}")
        row = rows[0]
        try:
            lot_size = int(str(row.get("LOTSIZE", 1)))
            decimals = int(str(row.get("DECIMALS", 2)))
            min_step = Decimal(str(row.get("MINSTEP", "0.01")))
        except (TypeError, ValueError, InvalidOperation) as exc:
            raise MoexIssError(
                f"Invalid instrument specification for {ticker}"
            ) from exc
        shortname = str(row.get("SHORTNAME") or row.get("NAME") or ticker)
        currency = str(row.get("FACEUNIT") or row.get("CURRENCYID") or "RUB")
        return InstrumentSpec(
            ticker=ticker,
            board_id=board_id,
            shortname=shortname,
            currency=currency,
            lot_size=lot_size,
            min_step=min_step,
            decimals=decimals,
            is_tradable=bool(row.get("STATUS") != "S"),
        )

    @staticmethod
    def _moscow_datetime(value: object) -> datetime | None:
        if not isinstance(value, str):
            return None
        try:
            parsed = datetime.fromisoformat(value)
        except ValueError:
            try:
                parsed = datetime.strptime(value, "%Y-%m-%d")
            except ValueError:
                logger.warning("Некорректная временная метка MOEX: %r", value)
                return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=MOSCOW)
        return parsed.astimezone(UTC)

    @staticmethod
    def _decimal(value: object) -> Decimal | None:
        if value is None:
            return None
        try:
            number = Decimal(str(value))
        except (InvalidOperation, ValueError):
            logger.warning("Некорректное числовое значение MOEX: %r", value)
            return None
        if not number.is_finite():
            logger.warning("Некорректное числовое значение MOEX: %r", value)
            return None
        return number

    def get_candles(
        self,
        ticker: str,
        board_id: str,
        date_from: date,
        date_till: date,
        interval: int,
        *,
        market: str = "shares",
    ) -> list[Quote]:
        url = (
            f"{self._base_url}/engines/stock/markets/{market}/boards/"
            f"{board_id}/securities/{ticker}/candles.json"
        )
        start = 0
        quotes: list[Quote] = []
        while True:
            payload = self._get(
                url,
                {
                    "from": date_from.isoformat(),
                    "till": date_till.isoformat(),
                    "interval": interval,
                    "start": start,
                },
            )
            rows = self._rows(payload, "candles")
            if not rows:
                break
            quotes.extend(self._normalize(rows))
            cursor = self._cursor(payload, "candles")
            start += len(rows)
            if cursor is not None:
                index = int(str(cursor.get("INDEX", 0)))
                total = int(str(cursor.get("TOTAL", 0)))
                page_size = int(str(cursor.get("PAGESIZE", 0)))
                if index + page_size >= total:
                    break
        return quotes

    def get_index_history(
        self,
        ticker: str,
        board_id: str,
        date_from: date,
        date_till: date,
        interval: int = DAILY_INTERVAL,
    ) -> list[Quote]:
        if interval != DAILY_INTERVAL:
            return self.get_candles(
                ticker,
                board_id,
                date_from,
                date_till,
                interval,
                market="index",
            )
        url = (
            f"{self._base_url}/history/engines/stock/markets/index/"
            f"boards/{board_id}/securities/{ticker}.json"
        )
        start = 0
        quotes: list[Quote] = []
        while True:
            payload = self._get(
                url,
                {
                    "from": date_from.isoformat(),
                    "till": date_till.isoformat(),
                    "start": start,
                },
            )
            rows = self._rows(payload, "history")
            if not rows:
                break
            quotes.extend(self._normalize_index(rows))
            cursor = self._cursor(payload, "history")
            start += len(rows)
            if cursor is not None:
                index = int(str(cursor.get("INDEX", 0)))
                total = int(str(cursor.get("TOTAL", 0)))
                page_size = int(str(cursor.get("PAGESIZE", 0)))
                if index + page_size >= total:
                    break
        return quotes

    @classmethod
    def _normalize(cls, rows: list[dict[str, object]]) -> list[Quote]:
        quotes: list[Quote] = []
        for row in rows:
            begin = cls._moscow_datetime(row.get("begin"))
            end = cls._moscow_datetime(row.get("end"))
            values = {
                name: cls._decimal(row.get(name))
                for name in ("open", "close", "high", "low", "volume", "value")
            }
            if (
                begin is None
                or end is None
                or any(value is None for value in values.values())
            ):
                logger.warning("Строка свечи MOEX отброшена из-за некорректных данных")
                continue
            quotes.append(
                Quote(
                    begin=begin,
                    end=end,
                    open=values["open"],  # type: ignore[arg-type]
                    close=values["close"],  # type: ignore[arg-type]
                    high=values["high"],  # type: ignore[arg-type]
                    low=values["low"],  # type: ignore[arg-type]
                    volume=values["volume"],
                    value=values["value"],  # type: ignore[arg-type]
                )
            )
        return quotes

    @classmethod
    def _normalize_index(cls, rows: list[dict[str, object]]) -> list[Quote]:
        quotes: list[Quote] = []
        for row in rows:
            trade_date_value = row.get("TRADEDATE")
            if not isinstance(trade_date_value, str):
                continue
            try:
                trade_date = date.fromisoformat(trade_date_value)
            except ValueError:
                logger.warning(
                    "Некорректная дата истории индекса MOEX: %r",
                    trade_date_value,
                )
                continue
            begin = datetime.combine(
                trade_date,
                datetime_time(9, 50),
                tzinfo=MOSCOW,
            ).astimezone(UTC)
            end = datetime.combine(
                trade_date,
                datetime_time(23, 50),
                tzinfo=MOSCOW,
            ).astimezone(UTC)
            names = ("OPEN", "CLOSE", "HIGH", "LOW", "VALUE")
            values = {name.lower(): cls._decimal(row.get(name)) for name in names}
            if any(value is None for value in values.values()):
                logger.warning(
                    "Строка истории индекса MOEX отброшена из-за некорректных данных"
                )
                continue
            volume = cls._decimal(row.get("VOLUME"))
            quotes.append(
                Quote(
                    begin=begin,
                    end=end,
                    open=values["open"],  # type: ignore[arg-type]
                    close=values["close"],  # type: ignore[arg-type]
                    high=values["high"],  # type: ignore[arg-type]
                    low=values["low"],  # type: ignore[arg-type]
                    volume=volume,
                    value=values["value"],  # type: ignore[arg-type]
                )
            )
        return quotes
