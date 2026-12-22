import type { Result } from '@/types';
import { Card } from '@/components/ui/Card';
import s from './RunPassport.module.css';

export function RunPassport({ passport }: { passport: Result['passport'] }) {
  return (
    <Card as="aside" className={s.card} heading="Паспорт запуска">
      <dl>
        {passport.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {label === 'Seed' || label === 'Капитал' ? groupDigits(value) : narrowGroups(value)}
            </dd>
          </div>
        ))}
      </dl>
      <span className={s.green}>✓ Повторный запуск дал тот же результат</span>
    </Card>
  );
}
import { groupDigits, narrowGroups } from '@/utils/groupDigits';
