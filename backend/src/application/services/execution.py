from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import UTC, date, datetime
from decimal import ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_UP, Decimal
from typing import TYPE_CHECKING
from zoneinfo import ZoneInfo

from src.application.schemas.report import EquityPointSchema, TradeLogItemSchema
from src.core.exceptions import ErrorMessage, ExecutionError
from src.domain.entities.enums import OrderSide
from src.domain.entities.trading import (
    Candle,
    OrderIntent,
    PortfolioSnapshot,
    PositionSnapshot,
)

if TYPE_CHECKING:
    from collections.abc import Mapping, Sequence

    from src.application.schemas.simulation import (
        ExecutionCostsConfig,
        StressScenarioConfig,
    )

MONEY_QUANTUM = Decimal("0.01")
PRICE_QUANTUM = Decimal("0.0001")
HUNDRED = Decimal("100")
ZERO = Decimal("0")
MOSCOW = ZoneInfo("Europe/Moscow")


@dataclass(frozen=True, slots=True)
class InstrumentConstraints:
    ticker: str
    lot_size: int
    min_step: Decimal

    def __post_init__(self) -> None:
        if not self.ticker:
            raise ExecutionError(ErrorMessage.EXECUTION_TICKER_EMPTY)
        if self.lot_size < 1:
            raise ExecutionError(ErrorMessage.EXECUTION_LOT_SIZE_INVALID)
        if self.min_step <= ZERO:
            raise ExecutionError(ErrorMessage.EXECUTION_MIN_STEP_INVALID)


@dataclass(frozen=True, slots=True)
class ExecutedTrade:
    log_item: TradeLogItemSchema
    realized_pnl: Decimal | None


@dataclass(frozen=True, slots=True)
class PendingOrder:
    ticker: str
    side: OrderSide
    target_weight: Decimal
    requested_qty: int | None
    remaining_qty: int | None
    created_at: datetime
    ready_at_step: int
    trading_date_msk: date


@dataclass(frozen=True, slots=True)
class _QueuedOrder:
    order: PendingOrder
    last_attempted_candle_end: datetime | None


class PortfolioExecutionEngine:
    def __init__(
        self,
        initial_capital: Decimal,
        costs: ExecutionCostsConfig,
        constraints: Mapping[str, InstrumentConstraints],
        stress_scenario: StressScenarioConfig | None,
    ) -> None:
        if initial_capital <= ZERO:
            raise ExecutionError(ErrorMessage.INITIAL_CAPITAL_NOT_POSITIVE)
        for ticker, constraint in constraints.items():
            if ticker != constraint.ticker:
                raise ExecutionError(ErrorMessage.EXECUTION_CONSTRAINT_TICKER_MISMATCH)

        self._cash = self._money(initial_capital)
        self._costs = costs
        self._constraints = dict(constraints)
        self._stress_scenario = stress_scenario
        self._quantities: dict[str, int] = {}
        self._average_prices: dict[str, Decimal] = {}
        self._last_prices: dict[str, Decimal] = {}
        self._pending_orders: list[_QueuedOrder] = []
        self._executed_trades: list[ExecutedTrade] = []
        self._closed_trade_pnls: list[Decimal] = []
        self._peak_equity = self._money(initial_capital)
        self._max_concentration_pct = ZERO.quantize(MONEY_QUANTUM)

    @staticmethod
    def _money(value: Decimal) -> Decimal:
        return value.quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)

    @staticmethod
    def _price(value: Decimal) -> Decimal:
        return value.quantize(PRICE_QUANTUM, rounding=ROUND_HALF_UP)

    @staticmethod
    def _utc_time(value: datetime) -> datetime:
        if value.utcoffset() is None:
            raise ExecutionError(ErrorMessage.EXECUTION_TIME_NOT_TIMEZONE_AWARE)
        return value.astimezone(UTC)

    def _constraint_for(self, ticker: str) -> InstrumentConstraints:
        try:
            return self._constraints[ticker]
        except KeyError as error:
            raise ExecutionError(
                ErrorMessage.EXECUTION_TICKER_NOT_CONFIGURED.format(ticker=ticker),
            ) from error

    def _market_value(self, ticker: str, price: Decimal | None = None) -> Decimal:
        quantity = self._quantities.get(ticker, 0)
        if quantity == 0:
            return ZERO.quantize(MONEY_QUANTUM)
        known_price = price
        if known_price is None:
            known_price = self._last_prices.get(ticker, self._average_prices[ticker])
        return self._money(Decimal(quantity) * known_price)

    def _total_equity(self) -> Decimal:
        market_value = sum(
            (self._market_value(ticker) for ticker in self._quantities),
            start=ZERO,
        )
        return self._money(self._cash + market_value)

    def _execution_price(
        self,
        order: PendingOrder,
        candle: Candle,
        current_date_msk: date,
        constraint: InstrumentConstraints,
    ) -> tuple[Decimal, Decimal]:
        target_price = self._price(candle.close)
        slippage_pct = self._costs.slippage_pct
        stress = self._stress_scenario
        if (
            stress is not None
            and stress.type == "volatility_spike"
            and stress.start_date <= current_date_msk <= stress.end_date
        ):
            slippage_pct *= stress.multiplier

        direction = (
            Decimal("1") + slippage_pct / HUNDRED
            if order.side is OrderSide.BUY
            else Decimal("1") - slippage_pct / HUNDRED
        )
        raw_execution_price = target_price * direction
        rounding = ROUND_CEILING if order.side is OrderSide.BUY else ROUND_FLOOR
        execution_price = (
            (raw_execution_price / constraint.min_step).to_integral_value(
                rounding=rounding,
            )
            * constraint.min_step
        ).quantize(PRICE_QUANTUM, rounding=ROUND_HALF_UP)
        if execution_price <= ZERO:
            raise ExecutionError(ErrorMessage.EXECUTION_PRICE_NOT_POSITIVE)
        return target_price, execution_price

    def _max_available_quantity(
        self,
        candle: Candle,
        volume_share: Decimal,
        lot_size: int,
    ) -> int:
        if candle.volume is None or candle.volume <= ZERO:
            return 0
        raw_max = int(
            (candle.volume * volume_share).to_integral_value(
                rounding=ROUND_FLOOR,
            )
        )
        return (raw_max // lot_size) * lot_size

    def submit_orders(
        self,
        orders: Sequence[OrderIntent],
        current_time: datetime,
        step_index: int,
    ) -> None:
        utc_time = self._utc_time(current_time)
        trading_date_msk = utc_time.astimezone(MOSCOW).date()
        for intent in orders:
            self._constraint_for(intent.ticker)
            pending_order = PendingOrder(
                ticker=intent.ticker,
                side=intent.side,
                target_weight=intent.target_weight,
                requested_qty=None,
                remaining_qty=None,
                created_at=utc_time,
                ready_at_step=step_index + self._costs.execution_delay_bars,
                trading_date_msk=trading_date_msk,
            )
            self._pending_orders.append(_QueuedOrder(pending_order, None))

    def process_step(
        self,
        current_time: datetime,
        step_index: int,
        latest_bars: Mapping[str, Candle],
    ) -> list[ExecutedTrade]:
        utc_time = self._utc_time(current_time)
        current_date_msk = utc_time.astimezone(MOSCOW).date()
        self._pending_orders = [
            queued
            for queued in self._pending_orders
            if queued.order.trading_date_msk >= current_date_msk
        ]
        self._last_prices.update(
            {
                ticker: self._price(candle.close)
                for ticker, candle in latest_bars.items()
            },
        )
        new_trades: list[ExecutedTrade] = []
        remaining_orders: list[_QueuedOrder] = []

        for queued in self._pending_orders:
            order = queued.order
            candle = latest_bars.get(order.ticker)
            if (
                step_index < order.ready_at_step
                or candle is None
                or queued.last_attempted_candle_end == candle.end
            ):
                remaining_orders.append(queued)
                continue

            constraint = self._constraint_for(order.ticker)
            target_price, execution_price = self._execution_price(
                order,
                candle,
                current_date_msk,
                constraint,
            )
            volume_share = self._costs.max_volume_share
            stress = self._stress_scenario
            if (
                stress is not None
                and stress.type == "liquidity_drop"
                and stress.start_date <= current_date_msk <= stress.end_date
            ):
                volume_share *= stress.multiplier
            max_available_qty = self._max_available_quantity(
                candle,
                volume_share,
                constraint.lot_size,
            )

            requested_qty = order.requested_qty
            remaining_qty = order.remaining_qty
            if requested_qty is None:
                requested_qty = self._requested_quantity(
                    order,
                    execution_price,
                    constraint.lot_size,
                )
                remaining_qty = requested_qty
            if remaining_qty is None:
                raise ExecutionError(ErrorMessage.EXECUTION_LOT_SIZE_INVALID)

            executed_qty = min(remaining_qty, max_available_qty)
            if order.side is OrderSide.BUY:
                executed_qty = min(
                    executed_qty,
                    self._affordable_buy_quantity(
                        executed_qty,
                        execution_price,
                        constraint.lot_size,
                    ),
                )
            else:
                current_qty = self._quantities.get(order.ticker, 0)
                executed_qty = min(executed_qty, current_qty)
                executed_qty = (
                    executed_qty // constraint.lot_size
                ) * constraint.lot_size

            if executed_qty == 0:
                remaining_orders.append(
                    _QueuedOrder(
                        replace(
                            order,
                            requested_qty=requested_qty,
                            remaining_qty=remaining_qty,
                        ),
                        candle.end,
                    ),
                )
                continue

            trade = self._execute_trade(
                order,
                requested_qty,
                executed_qty,
                target_price,
                execution_price,
                utc_time,
            )
            new_trades.append(trade)
            if executed_qty < remaining_qty:
                remaining_orders.append(
                    _QueuedOrder(
                        replace(
                            order,
                            requested_qty=requested_qty,
                            remaining_qty=remaining_qty - executed_qty,
                        ),
                        candle.end,
                    ),
                )

        self._pending_orders = remaining_orders
        self._executed_trades.extend(new_trades)
        self._update_peak_and_concentration()
        return new_trades

    def _requested_quantity(
        self,
        order: PendingOrder,
        execution_price: Decimal,
        lot_size: int,
    ) -> int:
        current_qty = self._quantities.get(order.ticker, 0)
        if order.side is OrderSide.BUY:
            target_notional = self._total_equity() * order.target_weight
            additional_notional = max(
                ZERO,
                target_notional - Decimal(current_qty) * execution_price,
            )
            requested_qty = int(
                (additional_notional / execution_price).to_integral_value(
                    rounding=ROUND_FLOOR,
                ),
            )
            requested_qty = (requested_qty // lot_size) * lot_size
            return self._affordable_buy_quantity(
                requested_qty,
                execution_price,
                lot_size,
            )
        if order.target_weight == ZERO:
            return current_qty
        total_equity = self._total_equity()
        excess_notional = max(
            ZERO,
            Decimal(current_qty) * execution_price - total_equity * order.target_weight,
        )
        requested_qty = int(
            (excess_notional / execution_price).to_integral_value(
                rounding=ROUND_FLOOR,
            ),
        )
        return min(current_qty, (requested_qty // lot_size) * lot_size)

    def _affordable_buy_quantity(
        self,
        quantity: int,
        execution_price: Decimal,
        lot_size: int,
    ) -> int:
        commission_multiplier = Decimal("1") + self._costs.commission_pct / HUNDRED
        affordable_qty = int(
            (self._cash / (execution_price * commission_multiplier)).to_integral_value(
                rounding=ROUND_FLOOR
            ),
        )
        affordable_qty = min(quantity, affordable_qty)
        affordable_qty = (affordable_qty // lot_size) * lot_size
        while affordable_qty > 0:
            notional = self._money(Decimal(affordable_qty) * execution_price)
            commission = self._money(
                notional * self._costs.commission_pct / HUNDRED,
            )
            if notional + commission <= self._cash:
                return affordable_qty
            affordable_qty -= lot_size
        return 0

    def _execute_trade(
        self,
        order: PendingOrder,
        requested_qty: int,
        executed_qty: int,
        target_price: Decimal,
        execution_price: Decimal,
        utc_time: datetime,
    ) -> ExecutedTrade:
        notional = self._money(Decimal(executed_qty) * execution_price)
        commission = self._money(
            notional * self._costs.commission_pct / HUNDRED,
        )
        slippage_cost = self._money(
            abs(execution_price - target_price) * Decimal(executed_qty),
        )
        total_cost = commission + slippage_cost
        old_qty = self._quantities.get(order.ticker, 0)
        old_average_price = self._average_prices.get(order.ticker, ZERO)
        realized_pnl: Decimal | None = None

        if order.side is OrderSide.BUY:
            new_qty = old_qty + executed_qty
            self._cash = self._money(self._cash - notional - commission)
            self._quantities[order.ticker] = new_qty
            self._average_prices[order.ticker] = self._price(
                (
                    Decimal(old_qty) * old_average_price
                    + Decimal(executed_qty) * execution_price
                )
                / Decimal(new_qty),
            )
        else:
            new_qty = old_qty - executed_qty
            self._cash = self._money(self._cash + notional - commission)
            realized_pnl = self._money(
                Decimal(executed_qty) * (execution_price - old_average_price)
                - commission,
            )
            self._closed_trade_pnls.append(realized_pnl)
            if new_qty == 0:
                self._quantities.pop(order.ticker, None)
                self._average_prices.pop(order.ticker, None)
            else:
                self._quantities[order.ticker] = new_qty

        log_item = TradeLogItemSchema(
            timestamp=utc_time,
            ticker=order.ticker,
            side=order.side.value,
            requested_qty=Decimal(requested_qty),
            executed_qty=Decimal(executed_qty),
            target_price=target_price,
            execution_price=execution_price,
            commission=commission,
            slippage_cost=slippage_cost,
            total_cost=total_cost,
            cash_after=self._cash,
            position_after=Decimal(new_qty),
            avg_entry_price_after=self._average_prices.get(order.ticker, ZERO).quantize(
                PRICE_QUANTUM,
                rounding=ROUND_HALF_UP,
            ),
        )
        return ExecutedTrade(log_item=log_item, realized_pnl=realized_pnl)

    def _update_peak_and_concentration(self) -> None:
        equity = self._total_equity()
        self._peak_equity = max(self._peak_equity, equity)
        if equity <= ZERO:
            return
        for ticker, quantity in self._quantities.items():
            if quantity == 0:
                continue
            concentration = (self._market_value(ticker) / equity * HUNDRED).quantize(
                MONEY_QUANTUM, rounding=ROUND_HALF_UP
            )
            self._max_concentration_pct = max(
                self._max_concentration_pct,
                concentration,
            )

    def snapshot(self, current_time: datetime) -> PortfolioSnapshot:
        utc_time = self._utc_time(current_time)
        positions = {
            ticker: PositionSnapshot(
                ticker=ticker,
                quantity=quantity,
                avg_entry_price=self._average_prices[ticker],
                market_value=self._market_value(ticker),
            )
            for ticker, quantity in self._quantities.items()
            if quantity > 0
        }
        total_equity = self._money(
            self._cash
            + sum(
                (position.market_value for position in positions.values()),
                start=ZERO,
            ),
        )
        return PortfolioSnapshot(
            current_time=utc_time,
            cash=self._cash,
            total_equity=total_equity,
            positions=positions,
        )

    def build_equity_point(
        self,
        current_time: datetime,
        benchmark_equity: Decimal,
    ) -> EquityPointSchema:
        snapshot = self.snapshot(current_time)
        drawdown_pct = (
            (snapshot.total_equity - self._peak_equity) / self._peak_equity * HUNDRED
        ).quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)
        return EquityPointSchema(
            timestamp=snapshot.current_time,
            equity=snapshot.total_equity,
            cash=self._cash,
            benchmark_equity=self._money(benchmark_equity),
            drawdown_pct=drawdown_pct,
        )

    @property
    def cash(self) -> Decimal:
        return self._cash

    @property
    def max_concentration_pct(self) -> Decimal:
        return self._max_concentration_pct

    @property
    def executed_trades(self) -> list[ExecutedTrade]:
        return self._executed_trades.copy()

    @property
    def closed_trade_pnls(self) -> list[Decimal]:
        return self._closed_trade_pnls.copy()

    @property
    def pending_orders_count(self) -> int:
        return len(self._pending_orders)
