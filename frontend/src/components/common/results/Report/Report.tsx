import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { EquityChart } from '@/components/common/charts/EquityChart';
import { SignalsChart } from '@/components/common/charts/SignalsChart';
import { Button } from '@/components/ui/Button';
import { PixelIcon } from '@/components/ui/PixelIcon';
import { ROUTES } from '@/config/routes';
import type { Result, Trade, TradeSelection } from '@/types';
import { downloadReport } from '@/utils/runs';

import { useRunComparison } from '../hooks/useRunComparison';
import { emptyFilters, useTradeFilters } from '../hooks/useTradeFilters';
import { ResultMetrics } from '../ResultMetrics';
import { RunPassport } from '../RunPassport';
import { TradesTable } from '../TradesTable';
import s from './Report.module.css';

const PREVIEW_SIZE = 6;

export function Report({ result }: { result: Result }) {
  const navigate = useNavigate();
  const comparison = useRunComparison(result);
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
