import csv
from collections.abc import Sequence
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from uuid import uuid4

import pytest

from src.application.schemas.passport import SimulationPassportSchema
from src.application.schemas.simulation import ExecutionCostsConfig
from src.application.schemas.strategies import (
    BuyAndHoldConfig,
    MACrossoverConfig,
    StrategyConfig,
)
from src.application.services.backtest_runner import (
    BacktestSimulationInput,
    execute_backtest_simulation,
)
from src.application.services.execution import InstrumentConstraints
from src.core.exceptions import MarketDataFileNotFoundError


def _write_csv(directory: Path, ticker: str, prices: Sequence[int]) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"{ticker}.csv"
    with path.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output)
        writer.writerow(
            ["begin", "end", "open", "close", "high", "low", "volume", "value"]
        )
        start = date(2021, 1, 1)
        for index, price in enumerate(prices):
            end = datetime.combine(
                start + timedelta(days=index),
                datetime.min.time(),
                tzinfo=UTC,
            ) + timedelta(hours=16)
            begin = end - timedelta(hours=1)
            writer.writerow(
                [
                    begin.isoformat(),
                    end.isoformat(),
                    price,
                    price,
                    price,
                    price,
                    100_000,
                    price * 100_000,
                ],
            )


def _simulation_input(
    directory: Path,
    strategy: StrategyConfig,
    prices: Sequence[int],
    costs: ExecutionCostsConfig,
    *,
    benchmark_prices: Sequence[int] | None = None,
) -> BacktestSimulationInput:
    _write_csv(directory, "AAA", prices)
    csv_filenames = ["AAA.csv"]
    if benchmark_prices is not None:
        _write_csv(directory, "IMOEX", benchmark_prices)
        csv_filenames.append("IMOEX.csv")

    start = date(2021, 1, 1)
    end = start + timedelta(days=len(prices) - 1)
    passport = SimulationPassportSchema(
        dataset_id=uuid4(),
        dataset_version="test-version",
        tickers=["AAA"],
        benchmark_ticker="IMOEX",
        period_start=start,
        period_end=end,
        initial_capital=Decimal("10000"),
        seed=42,
        code_version="test",
        strategy=strategy,
        execution_costs=costs,
        stress_scenario=None,
    )
    return BacktestSimulationInput(
        storage_path=str(directory),
        csv_filenames=tuple(csv_filenames),
        has_benchmark=benchmark_prices is not None,
        constraints={
            "AAA": InstrumentConstraints(
                ticker="AAA",
                lot_size=1,
                min_step=Decimal("0.01"),
            ),
        },
        passport=passport,
    )


def _execution_costs(
    commission_pct: str = "0",
    slippage_pct: str = "0",
) -> ExecutionCostsConfig:
    return ExecutionCostsConfig(
        commission_pct=Decimal(commission_pct),
        execution_delay_bars=0,
        slippage_pct=Decimal(slippage_pct),
        max_volume_share=Decimal("1"),
    )


def test_buy_and_hold_records_equity_trades_indicators_and_benchmark(
    tmp_path: Path,
) -> None:
    simulation_input = _simulation_input(
        tmp_path,
        BuyAndHoldConfig(),
        [10, 12, 11, 15],
        _execution_costs(),
        benchmark_prices=[100, 105, 102, 110],
    )

    result = execute_backtest_simulation(simulation_input)

    assert result.metrics.final_equity is not None
    assert result.metrics.total_costs is not None
    assert result.metrics.total_costs >= 0
    assert len(result.report_data.equity_curve) == 4
    assert result.report_data.trades
    assert len(result.report_data.indicators["AAA"]) == 4
    assert all(
        point.timestamp.tzinfo == UTC for point in result.report_data.equity_curve
    )


def test_ma_crossover_records_indicators_and_buys_and_sells(tmp_path: Path) -> None:
    simulation_input = _simulation_input(
        tmp_path,
        MACrossoverConfig(fast_window=1, slow_window=3),
        [10, 10, 10, 20, 20, 20, 5, 5, 5, 25, 25, 2],
        _execution_costs(),
    )

    result = execute_backtest_simulation(simulation_input)

    assert result.report_data.trades
    assert {trade.side for trade in result.report_data.trades} == {"buy", "sell"}
    assert any(
        "sma_fast" in point and "sma_slow" in point
        for point in result.report_data.indicators["AAA"]
    )


def test_identical_inputs_produce_identical_results(tmp_path: Path) -> None:
    simulation_input = _simulation_input(
        tmp_path,
        BuyAndHoldConfig(),
        [10, 12, 11, 15],
        _execution_costs("0.1", "0.2"),
        benchmark_prices=[100, 105, 102, 110],
    )

    first_result = execute_backtest_simulation(simulation_input)
    second_result = execute_backtest_simulation(simulation_input)

    assert first_result.metrics == second_result.metrics
    assert first_result.report_data == second_result.report_data


def test_execution_costs_reduce_return_and_are_reported(tmp_path: Path) -> None:
    prices = [10, 12, 11, 15]
    without_costs = execute_backtest_simulation(
        _simulation_input(
            tmp_path / "without", BuyAndHoldConfig(), prices, _execution_costs()
        ),
    )
    with_costs = execute_backtest_simulation(
        _simulation_input(
            tmp_path / "with",
            BuyAndHoldConfig(),
            prices,
            _execution_costs("0.5", "0.5"),
        ),
    )

    assert with_costs.metrics.total_return_pct <= without_costs.metrics.total_return_pct
    assert with_costs.metrics.total_costs > 0


def test_missing_csv_raises_market_data_file_not_found(tmp_path: Path) -> None:
    simulation_input = _simulation_input(
        tmp_path,
        BuyAndHoldConfig(),
        [10, 12],
        _execution_costs(),
    )
    missing_input = BacktestSimulationInput(
        storage_path=simulation_input.storage_path,
        csv_filenames=("MISSING.csv",),
        has_benchmark=False,
        constraints=simulation_input.constraints,
        passport=simulation_input.passport,
    )

    with pytest.raises(MarketDataFileNotFoundError):
        execute_backtest_simulation(missing_input)
