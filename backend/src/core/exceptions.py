from enum import StrEnum


class ErrorMessage(StrEnum):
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
