from enum import StrEnum


class DataSource(StrEnum):
    MOEX_ISS = "moex_iss"
    SYNTHETIC = "synthetic"


class DatasetStatus(StrEnum):
    DOWNLOADING = "downloading"
    READY = "ready"
    FAILED = "failed"


class InstrumentType(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class StrategyName(StrEnum):
    BUY_AND_HOLD = "buy_and_hold"
    MA_CROSSOVER = "ma_crossover"
    MEAN_REVERSION = "mean_reversion"
