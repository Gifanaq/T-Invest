import type { Result } from '@/types';
import { cn, capitalSummary } from '@/utils';
import { Card } from '@/components/ui/Card';
import s from './ResultMetrics.module.css';

export function ResultMetrics({ result: r }: { result: Result }) {
  const loss = r.finalCapital !== null && r.finalCapital < r.initialCapital;
  const returnColor = loss ? s.red : s.green;
  return (
    <div className={s.metrics}>
      {r.metrics.slice(0, 6).map(({ label, value, hint }) => (
        <Card className={s.card} key={label}>
          <span>{label}</span>
          <strong
            className={
              label === 'Доходность' ? returnColor : label === 'Макс. просадка' ? s.red : undefined
            }
          >
            {groupDigits(value)}
          </strong>
          {label === 'Доходность' && r.finalCapital !== null ? (
            <span className={cn(s.profit, returnColor)}>
              {loss ? 'Убыток' : 'Прибыль'} {capitalSummary(r).profit}
            </span>
          ) : (
            <small>{hint}</small>
          )}
        </Card>
      ))}
    </div>
  );
}
import { groupDigits } from '@/utils/groupDigits';
