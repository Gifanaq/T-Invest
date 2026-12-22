from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime, time
from pathlib import Path
from typing import assert_never

from src.application.schemas.metrics import RunMetricsSchema
from src.application.schemas.passport import SimulationPassportSchema
from src.application.schemas.report import ReportDataSchema
from src.application.schemas.strategies import (
    BuyAndHoldConfig,
    MACrossoverConfig,
    MeanReversionConfig,
    StrategyConfig,
)
from src.application.services.benchmark import ImoexBenchmarkTracker
from src.application.services.execution import (
    InstrumentConstraints,
    PortfolioExecutionEngine,
)
from src.application.services.metrics import calculate_run_metrics
from src.application.strategies.buy_and_hold import BuyAndHoldStrategy
from src.application.strategies.ma_crossover import MACrossoverStrategy
from src.application.strategies.mean_reversion import MeanReversionStrategy
from src.domain.interfaces.strategy import BaseStrategy
from src.infrastructure.adapters.pit_data_streamer import PITDataStreamer


@dataclass(frozen=True, slots=True)
class BacktestSimulationInput:
    storage_path: str
    csv_filenames: tuple[str, ...]
    has_benchmark: bool
    constraints: Mapping[str, InstrumentConstraints]
    passport: SimulationPassportSchema
    base_dir: Path | None = None


@dataclass(frozen=True, slots=True)
class BacktestSimulationResult:
    metrics: RunMetricsSchema
    report_data: ReportDataSchema


def _build_strategy(config: StrategyConfig, tickers: Sequence[str]) -> BaseStrategy:
    match config:
        case BuyAndHoldConfig():
            return BuyAndHoldStrategy(config, tickers)
        case MACrossoverConfig():
            return MACrossoverStrategy(config, tickers)
        case MeanReversionConfig():
            return MeanReversionStrategy(config, tickers)
    assert_never(config)


def execute_backtest_simulation(
    simulation_input: BacktestSimulationInput,
) -> BacktestSimulationResult:
    passport = simulation_input.passport
    period_start = datetime.combine(passport.period_start, time.min, tzinfo=UTC)
    period_end = datetime.combine(passport.period_end, time.max, tzinfo=UTC)
    streamer = PITDataStreamer.from_csv_files(
        simulation_input.storage_path,
        simulation_input.csv_filenames,
        base_dir=simulation_input.base_dir,
        period_start=period_start,
        period_end=period_end,
        step_tickers=passport.tickers,
    )
    strategy = _build_strategy(passport.strategy, passport.tickers)
    engine = PortfolioExecutionEngine(
        initial_capital=passport.initial_capital,
        costs=passport.execution_costs,
        constraints=simulation_input.constraints,
        stress_scenario=passport.stress_scenario,
    )
    benchmark_tracker = (
        ImoexBenchmarkTracker(
            passport.initial_capital,
            benchmark_ticker=passport.benchmark_ticker,
        )
        if simulation_input.has_benchmark
        else None
    )

    equity_curve = []
    indicators: dict[str, list[dict[str, object]]] = {}
    for step_index, current_time in enumerate(streamer):
        latest_bars = {
            ticker: bar
            for ticker in passport.tickers
            if (bar := streamer.get_latest_bar(ticker)) is not None
        }
        engine.process_step(current_time, step_index, latest_bars)
        snapshot = engine.snapshot(current_time)
        step_output = strategy.on_bar(current_time, streamer, snapshot)
        if step_output.orders:
            engine.submit_orders(step_output.orders, current_time, step_index)
            if passport.execution_costs.execution_delay_bars == 0:
                engine.process_step(current_time, step_index, latest_bars)

        for ticker, latest_bar in latest_bars.items():
            if latest_bar.end != current_time:
                continue
            indicator_values = step_output.indicators.get(ticker, {})
            indicators.setdefault(ticker, []).append(
                {
                    "timestamp": current_time.isoformat(),
                    "close": str(latest_bar.close),
                    **{key: str(value) for key, value in indicator_values.items()},
                },
            )

        benchmark_equity = (
            benchmark_tracker.step(current_time, streamer)
            if benchmark_tracker is not None
            else passport.initial_capital
        )
        equity_curve.append(engine.build_equity_point(current_time, benchmark_equity))

    trades = [trade.log_item for trade in engine.executed_trades]
    metrics = calculate_run_metrics(
        initial_capital=passport.initial_capital,
        equity_curve=equity_curve,
        trades=trades,
        max_concentration_pct=engine.max_concentration_pct,
        closed_trade_pnls=engine.closed_trade_pnls,
    )
    report_data = ReportDataSchema(
        equity_curve=equity_curve,
        trades=trades,
        indicators=indicators,
    )
    return BacktestSimulationResult(metrics=metrics, report_data=report_data)
