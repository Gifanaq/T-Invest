export type StrategyId = 'buy_and_hold' | 'ma_crossover' | 'mean_reversion';

export type StressScenarioType = 'volatility_spike' | 'liquidity_drop';

export interface StrategyDefinition {
  id: StrategyId;
  label: string;
  description: string;
}

export interface ResearchFormValues {
  strategy: StrategyId;
  allocationPercent: string;
  shortMa: string;
  longMa: string;
  meanWindow: string;
  deviationThreshold: string;
  dataVersionId: string;
  instruments: string;
  dateFrom: string;
  dateTo: string;
  initialCapital: string;
  commissionPercent: string;
  slippagePercent: string;
  executionDelayBars: string;
  liquidityLimitPercent: string;
  stressEnabled: boolean;
  stressType: StressScenarioType;
  stressStartDate: string;
  stressEndDate: string;
  stressVolatilityMultiplier: string;
  stressLiquidityPercent: string;
  seed: string;
}

export type ResearchFormField = keyof ResearchFormValues;

export type ResearchFormErrors = Partial<Record<ResearchFormField, string>>;

export interface PassportField {
  label: string;
  value: string;
  stacked?: boolean;
}

export interface ResearchRunConfig {
  id: string;
  strategy: StrategyId;
  strategyTitle: string;
  dataVersionId: string;
  instruments: string[];
  dateFrom: string;
  dateTo: string;
  initialCapital: number;
  commissionPercent: number;
  slippagePercent: number;
  executionDelayMinutes: number;
  liquidityLimitPercent: number;
  stressEnabled: boolean;
  stressType: StressScenarioType;
  stressStartDate: string;
  stressDurationDays: number;
  stressVolatilityMultiplier: number;
  stressLiquidityPercent: number;
  seed: number;
  codeVersion: string;
  shortMa?: number;
  longMa?: number;
  meanWindow?: number;
  deviationThreshold?: number;
}

export type ResearchRunStatus = 'running' | 'completed' | 'failed';

export type RunStageStatus = 'done' | 'active' | 'pending' | 'failed';

export interface RunStage {
  id: string;
  label: string;
  status: RunStageStatus;
  detail?: string;
}

export type RunLogLevel = 'info' | 'warn' | 'error' | 'success';

export interface RunLogEntry {
  id: string;
  timestamp: string;
  message: string;
  level?: RunLogLevel;
}

export interface ResearchRunState {
  id: string;
  title: string;
  period: string;
  dataVersion: string;
  seed: number;
  status: ResearchRunStatus;
  progressLabel: string;
  progressPercent: number;
  simulationTimestamp: string;
  stages: RunStage[];
  logs: RunLogEntry[];
  errorMessage?: string;
  resultId?: string;
  /** Если true, страница плавно проигрывает симуляцию до завершения. */
  isSimulated?: boolean;
  instruments?: string[];
  totalDays?: number;
}
