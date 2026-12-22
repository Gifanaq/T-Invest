from enum import StrEnum
from typing import ClassVar


class ErrorMessage(StrEnum):
    LOGIN_ALREADY_REGISTERED = "Login is already registered"
    INVALID_LOGIN_OR_PASSWORD = "Invalid login or password"  # noqa: S105
    INVALID_OR_EXPIRED_TOKEN = "Invalid or expired token"  # noqa: S105
    INVALID_TOKEN_TYPE = "Invalid token type"  # noqa: S105
    INVALID_ACCESS_TOKEN = "Invalid access token"  # noqa: S105
    INVALID_TOKEN_SUBJECT = "Invalid token subject"  # noqa: S105
    REFRESH_TOKEN_INACTIVE = "Refresh token is no longer active"  # noqa: S105
    BEARER_TOKEN_REQUIRED = "Bearer token is required"  # noqa: S105
    REFRESH_TOKEN_REQUIRED = "Refresh token is required"  # noqa: S105
    DATASET_NOT_FOUND = "Dataset not found"
    DATASET_NOT_READY = "Dataset is not ready"
    RUN_NOT_FOUND = "Run not found"
    TICKER_NOT_IN_DATASET = "Ticker is not in dataset"
    TICKER_NOT_TRADABLE = "Ticker is not tradable"
    INTERNAL_SIMULATION_ERROR = "Internal simulation error"
    FAST_WINDOW_GE_SLOW_WINDOW = "fast_window must be less than slow_window"
    STRESS_START_AFTER_END = "start_date must be less than or equal to end_date"
    VOLATILITY_MULTIPLIER_TOO_LOW = "volatility_spike multiplier must be greater than 1"
    LIQUIDITY_MULTIPLIER_OUT_OF_RANGE = "liquidity_drop multiplier must be less than 1"
    TICKERS_EMPTY_STRING = "tickers must not contain empty strings"
    TICKERS_DUPLICATES = "tickers must not contain duplicates"
    BENCHMARK_TICKER_NOT_TRADABLE = "IMOEX is a benchmark index and cannot be traded"
    CAPITAL_TOO_MANY_DECIMAL_PLACES = (
        "initial_capital must have no more than 2 decimal places"
    )
    PERIOD_START_OUT_OF_RANGE = (
        "period_start must be within the supported research period"
    )
    PERIOD_END_OUT_OF_RANGE = "period_end must be within the supported research period"
    PERIOD_START_GE_END = "period_start must be earlier than period_end"
    STRESS_DATES_OUT_OF_PERIOD = (
        "stress_scenario dates must be within the backtest period"
    )
    CANDLE_BEGIN_AFTER_END = "candle begin must be less than or equal to end"
    CANDLE_CLOSE_NOT_POSITIVE = "candle close must be greater than zero"
    BUY_TARGET_WEIGHT_OUT_OF_RANGE = (
        "BUY target_weight must be greater than 0 and at most 1"
    )
    SELL_TARGET_WEIGHT_OUT_OF_RANGE = (
        "SELL target_weight must be at least 0 and less than 1"
    )
    STRATEGY_TICKERS_EMPTY = "tickers must not be empty"
    STRATEGY_WEIGHT_TOO_SMALL = "allocation_pct is too small for the number of tickers"
    INITIAL_CAPITAL_NOT_POSITIVE = "initial_capital must be greater than zero"
    TIMESTAMPS_NOT_SORTED = "timestamps must be sorted in ascending order"
    BENCHMARK_BARS_NOT_SORTED = (
        "benchmark_bars must be sorted by end in ascending order"
    )
    DATASET_FILES_EMPTY = "csv_filenames must not be empty"
    DATASET_DIRECTORY_NOT_FOUND = (
        "Dataset directory does not exist or is not a directory: {path}"
    )
    DATASET_FILE_NOT_FOUND = "Dataset file does not exist or is not a file: {path}"
    CSV_FILE_EMPTY = "CSV file is empty: {path}"
    CSV_REQUIRED_COLUMNS_MISSING = (
        "CSV file is missing required columns: {path} ({columns})"
    )
    CSV_ROW_INVALID = "CSV row contains invalid or missing values: {path} ({detail})"
    CSV_TIMESTAMP_NOT_TIMEZONE_AWARE = "CSV timestamps must include a timezone: {path}"
    DUPLICATE_CANDLE_END = "Ticker contains candles with duplicate end times: {ticker}"
    PIT_CURRENT_TIME_NOT_SET = "PIT data is unavailable before iteration starts"
    PIT_AS_OF_AFTER_CURRENT_TIME = "as_of must not be later than current_time"
    PIT_TIMESTAMP_NOT_TIMEZONE_AWARE = "PIT timestamps must include a timezone"
    PIT_PERIOD_START_AFTER_END = "period_start must not be later than period_end"
    BAR_LIMIT_NEGATIVE = "limit must not be negative"
    EXECUTION_TICKER_EMPTY = "instrument ticker must not be empty"
    EXECUTION_LOT_SIZE_INVALID = "lot_size must be greater than or equal to 1"
    EXECUTION_MIN_STEP_INVALID = "min_step must be greater than zero"
    EXECUTION_CONSTRAINT_TICKER_MISMATCH = (
        "instrument constraint key must match its ticker"
    )
    EXECUTION_TICKER_NOT_CONFIGURED = "instrument constraints not found: {ticker}"
    EXECUTION_TIME_NOT_TIMEZONE_AWARE = "execution timestamps must be timezone-aware"
    EXECUTION_PRICE_NOT_POSITIVE = "execution price must be greater than zero"


class AppError(Exception):
    error_code: ClassVar[str] = "APP_ERROR"

    def __init__(self, message: ErrorMessage | str) -> None:
        self.message = str(message)
        super().__init__(self.message)


class DomainError(AppError):
    error_code: ClassVar[str] = "DOMAIN_ERROR"


class InvalidMarketDataError(DomainError):
    error_code: ClassVar[str] = "INVALID_MARKET_DATA"


class InvalidOrderError(DomainError):
    error_code: ClassVar[str] = "INVALID_ORDER"


class ExecutionError(DomainError):
    error_code: ClassVar[str] = "EXECUTION_ERROR"


class StrategyConfigurationError(DomainError):
    error_code: ClassVar[str] = "STRATEGY_CONFIGURATION_ERROR"


class BenchmarkError(DomainError):
    error_code: ClassVar[str] = "BENCHMARK_ERROR"


class MarketDataError(AppError):
    error_code: ClassVar[str] = "MARKET_DATA_ERROR"


class MoexIssError(MarketDataError):
    error_code: ClassVar[str] = "MOEX_ISS_ERROR"


class MarketDataFileNotFoundError(MarketDataError):
    error_code: ClassVar[str] = "MARKET_DATA_FILE_NOT_FOUND"


class PITViolationError(DomainError):
    error_code: ClassVar[str] = "PIT_VIOLATION"


class UnauthorizedError(DomainError):
    error_code: ClassVar[str] = "UNAUTHORIZED"


class ForbiddenError(DomainError):
    error_code: ClassVar[str] = "FORBIDDEN"


class NotFoundError(DomainError):
    error_code: ClassVar[str] = "NOT_FOUND"


class ConflictError(DomainError):
    error_code: ClassVar[str] = "CONFLICT"


class InvalidInputError(DomainError):
    error_code: ClassVar[str] = "INVALID_INPUT"
