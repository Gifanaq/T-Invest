import { mockResearchRuns } from '@/mocks';
import type { ResearchRunConfig, ResearchRunState } from '@/types';

const STORAGE_KEY = 'pixeltrader.researchRuns';

export function clearResearchRuns(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable in privacy mode.
  }
}

function readStoredRuns(): ResearchRunState[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ResearchRunState[]) : [];
  } catch {
    return [];
  }
}

function writeStoredRuns(runs: ResearchRunState[]): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function estimateTradingDays(dateFrom: string, dateTo: string): number {
  const from = Date.parse(dateFrom);
  const to = Date.parse(dateTo);
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return 1;
  const calendarDays = Math.floor((to - from) / 86_400_000) + 1;
  return Math.max(1, Math.round((calendarDays * 5) / 7));
}

export function getNextRunId(): string {
  const all = [...mockResearchRuns, ...readStoredRuns()];
  let maxNumber = 42;
  for (const run of all) {
    const match = /^R-(\d+)$/.exec(run.id);
    if (match?.[1]) {
      const value = Number.parseInt(match[1], 10);
      if (value > maxNumber) maxNumber = value;
    }
  }
  return `R-${String(maxNumber + 1).padStart(4, '0')}`;
}

export function getResearchRun(id: string): ResearchRunState | undefined {
  const stored = readStoredRuns().find((run) => run.id === id);
  if (stored) return stored;
  return mockResearchRuns.find((run) => run.id === id);
}

export function saveResearchRun(run: ResearchRunState): void {
  const current = readStoredRuns().filter((item) => item.id !== run.id);
  writeStoredRuns([run, ...current]);
}

export function createInitialRunState(config: ResearchRunConfig): ResearchRunState {
  const now = formatClock(new Date());
  const totalDays = estimateTradingDays(config.dateFrom, config.dateTo);
  const [y, m, d] = config.dateFrom.split('-');
  const startLabel = y && m && d ? `${d}.${m}.${y}, 10:00 МСК` : `${config.dateFrom}, 10:00 МСК`;

  return {
    id: config.id,
    title: config.strategyTitle,
    period: `${config.dateFrom} — ${config.dateTo}`,
    dataVersion: config.dataVersionId,
    seed: config.seed,
    status: 'running',
    progressLabel: 'Проверка параметров',
    progressPercent: 10,
    simulationTimestamp: startLabel,
    stages: [
      { id: 'validate', label: 'Проверка параметров', status: 'active', detail: 'проверка...' },
      { id: 'load', label: 'Загрузка данных', status: 'pending' },
      { id: 'simulate', label: 'Симуляция торговли', status: 'pending' },
      { id: 'metrics', label: 'Расчёт метрик', status: 'pending' },
      { id: 'passport', label: 'Паспорт запуска', status: 'pending' },
    ],
    logs: [
      {
        id: `${config.id}-l1`,
        timestamp: now,
        message: `Запуск ${config.id}: ${config.strategyTitle}, seed ${config.seed}`,
        level: 'info',
      },
    ],
    isSimulated: true,
    instruments: config.instruments,
    totalDays,
  };
}
