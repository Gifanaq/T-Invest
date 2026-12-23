import { useEffect, useMemo, useRef, useState } from 'react';
import { generatePath, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { getRunResult } from '@/services/api';
import { ROUTES } from '@/config/routes';
import { compareRuns } from '@/utils/compareRuns';
import { toResult } from '@/utils/toResult';
import { downloadReport, isBackendRunId } from '@/utils';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { emptyFilters, useTradeFilters } from '@/hooks';
import { useDatasetStore } from '@/stores';
import type { Result, RunDetailResponse, Trade, TradeSelection } from '@/types';
import { Button } from '@/components/ui/Button';
import { PixelIcon } from '@/components/ui/PixelIcon';
import { EquityChart } from '@/components/common/EquityChart';
import { SignalsChart } from '@/components/common/SignalsChart';
import { RunPassport } from '@/components/common/RunPassport';
import { ResultMetrics } from '@/components/common/ResultMetrics';
import { TradesTable } from '@/components/common/TradesTable';
import s from './ResultsPage.module.css';

const PREVIEW_SIZE = 6;

export function ResultsPage() {
  const { id } = useParams();
  return isBackendRunId(id) ? <ReportLoader key={id} id={id} /> : <NotFoundPage />;
}

function ReportLoader({ id }: { id: string }) {
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState<RunDetailResponse | null>(null);
  const dataset = useDatasetStore((state) =>
    state.datasets.find((item) => item.id === run?.passport_config.dataset_id),
  );
  const result = useMemo(
    () => (run ? toResult(run, dataset?.name, dataset?.timeframe) : null),
    [run, dataset],
  );
  const [error, setError] = useState('');
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getRunResult(id, controller.signal)
      .then((run) => {
        if (controller.signal.aborted) return;
        if (run.status !== 'completed') {
          setShowStatus(true);
          return;
        }
        if (run.report_data) setRun(run);
        else setError('Сервер не вернул данные отчёта.');
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'Не удалось загрузить отчёт');
        }
      });
    return () => controller.abort();
  }, [id, attempt]);

  if (showStatus) return <Navigate replace to={generatePath(ROUTES.researchStatus, { id })} />;
  if (error) {
    return (
      <div className={s.page}>
        <p role="alert">{error}</p>
        <Button
          onClick={() => {
            setError('');
            setAttempt((value) => value + 1);
          }}
        >
          Повторить загрузку
        </Button>
      </div>
    );
  }
  return result ? <Report result={result} /> : <p role="status">Загрузка отчёта...</p>;
}

function Report({ result }: { result: Result }) {
  const navigate = useNavigate();
  const originalId = useLocation().state?.originalId;
  const [comparison, setComparison] = useState('');
  useEffect(() => {
    if (!isBackendRunId(originalId) || originalId === result.id) return;
    const controller = new AbortController();
    void getRunResult(originalId, controller.signal)
      .then((original) => {
        if (!controller.signal.aborted) setComparison(compareRuns(original, result.raw));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setComparison('Не удалось получить исходный отчёт для сравнения.');
      });
    return () => controller.abort();
  }, [originalId, result.id, result.raw]);
  const [expanded, setExpanded] = useState(false);
  const chartRef = useRef<((trade: Trade) => void) | null>(null);
  const [hover, setHover] = useState<Trade | null>(null);
  const [selection, setSelection] = useState<TradeSelection | null>(null);
  const { filters, setFilters, newestFirst } = useTradeFilters(result.trades);

  const showTrade = (trade: Trade) => {
    if (!newestFirst.includes(trade)) {
      setFilters(emptyFilters);
      setExpanded(true);
    } else if (newestFirst.indexOf(trade) >= PREVIEW_SIZE) setExpanded(true);
    setHover(null);
    setSelection({ target: 'table', trade });
  };
  return (
    <div className={s.page}>
      <div className={s.header}>
        <div>
          <span className={s.stamp} title={result.id}>
            {result.id.slice(0, 8)} · {result.finished}
          </span>
          <h1>{result.title}</h1>
          {result.instruments} · {result.period}
        </div>
        <div className={s.actions}>
          <Button
            raised
            variant="secondary"
            onClick={() =>
              navigate(ROUTES.research, {
                state: { passport: result.raw.passport_config, originalId: result.id },
              })
            }
          >
            <PixelIcon name="repeat" /> Повторить по паспорту
          </Button>
          <Button raised onClick={() => downloadReport(result)}>
            <PixelIcon name="download" /> Выгрузить отчёт
          </Button>
        </div>
        {comparison && <p role="status">{comparison}</p>}
      </div>
      <ResultMetrics result={result} />
      <div className={s.panels}>
        <EquityChart
          trades={newestFirst}
          chartRef={chartRef}
          result={result}
          selection={selection}
          hover={hover}
          onSelect={showTrade}
        />
        <RunPassport passport={result.passport} />
      </div>
      <SignalsChart result={result} selection={selection} onHover={setHover} onSelect={showTrade} />
      <TradesTable
        previewSize={PREVIEW_SIZE}
        result={result}
        filters={filters}
        onFilter={(next) => {
          setFilters(next);
          setSelection(null);
          setHover(null);
          setExpanded(false);
        }}
        newestFirst={newestFirst}
        expanded={expanded}
        setExpanded={setExpanded}
        selection={selection}
        onHover={setHover}
        onSelect={(trade) => {
          setHover(null);
          setSelection({ target: 'chart', trade });
          chartRef.current?.(trade);
        }}
      />
    </div>
  );
}
