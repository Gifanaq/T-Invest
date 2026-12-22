import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { results } from '@/mocks';
import { downloadReport, isBackendRunId } from '@/utils';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { emptyFilters, useTradeFilters } from '@/hooks';
import type { Trade, TradeSelection } from '@/types';
import { Button } from '@/components/ui/Button';
import { PixelIcon } from '@/components/ui/PixelIcon';
import { EquityChart } from '@/components/common/EquityChart';
import { SignalsChart } from '@/components/common/SignalsChart';
import { RunPassport } from '@/components/common/RunPassport';
import { RunSummaryPreview } from '@/components/common/RunSummaryPreview';
import { ResultMetrics } from '@/components/common/ResultMetrics';
import { TradesTable } from '@/components/common/TradesTable';
import s from './ResultsPage.module.css';

const PREVIEW_SIZE = 6;

export function ResultsPage() {
  const { id } = useParams();
  const result = results.find((item) => item.id === id);
  const [previousId, setPreviousId] = useState(id);
  const [expanded, setExpanded] = useState(false);
  const chartRef = useRef<((trade: Trade) => void) | null>(null);
  const [hover, setHover] = useState<Trade | null>(null);
  const [selection, setSelection] = useState<TradeSelection | null>(null);
  const { filters, setFilters, newestFirst } = useTradeFilters(result?.trades ?? []);

  if (previousId !== id) {
    setPreviousId(id);
    setExpanded(false);
    setHover(null);
    setSelection(null);
    setFilters(emptyFilters);
  }

  if (!result) {
    return isBackendRunId(id) ? <RunSummaryPreview id={id} /> : <NotFoundPage />;
  }

  const showTrade = (trade: Trade) => {
    if (newestFirst.indexOf(trade) >= PREVIEW_SIZE) setExpanded(true);
    setHover(null);
    setSelection({ target: 'table', trade });
  };
  return (
    <div key={id} className={s.page}>
      <div className={s.header}>
        <div>
          <span className={s.stamp}>
            {result.id} · {result.finished}
          </span>
          <h1>{result.title}</h1>
          {result.instruments} · {result.period}
        </div>
        <div className={s.actions}>
          <span title="Повторный запуск будет доступен после подключения сервера">
            <Button raised variant="secondary" disabled>
              <PixelIcon name="repeat" /> Повторить по паспорту
            </Button>
          </span>
          <Button raised onClick={() => downloadReport(result)}>
            <PixelIcon name="download" /> Выгрузить отчёт
          </Button>
        </div>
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
      <SignalsChart result={result} />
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
