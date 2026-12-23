import type { DayType } from '@/types';
import { cn } from '@/utils/cn';

import styles from './MonthCalendar.module.css';

const WEEKDAYS = [
  { short: 'Пн', full: 'Понедельник' },
  { short: 'Вт', full: 'Вторник' },
  { short: 'Ср', full: 'Среда' },
  { short: 'Чт', full: 'Четверг' },
  { short: 'Пт', full: 'Пятница' },
  { short: 'Сб', full: 'Суббота' },
  { short: 'Вс', full: 'Воскресенье' },
] as const;

const DAY_TYPE_LABEL: Record<DayType, string | null> = {
  trading: null,
  weekend: 'выходной',
  holiday: 'праздник',
};

interface MonthCalendarProps {
  year: number;
  /** Номер месяца: 1–12. */
  month: number;
  /** Тип каждого дня месяца (ключ — число месяца). Чего нет, определяется по дню недели. */
  dayTypes?: Partial<Record<number, DayType>>;
  className?: string;
}

function getMonthName(year: number, month: number): string {
  const name = new Intl.DateTimeFormat('ru-RU', { month: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function getDefaultDayType(year: number, month: number, day: number): DayType {
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday === 0 || weekday === 6 ? 'weekend' : 'trading';
}

/** Недели месяца, начиная с понедельника. Пустые клетки заполнены null. */
function buildWeeks(year: number, month: number): (number | null)[][] {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;

  const cells: (number | null)[] = [
    ...new Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (number | null)[][] = [];
  for (let start = 0; start < cells.length; start += 7) {
    weeks.push(cells.slice(start, start + 7));
  }
  return weeks;
}

export function MonthCalendar({ year, month, dayTypes = {}, className }: MonthCalendarProps) {
  const weeks = buildWeeks(year, month);

  return (
    <div className={cn(styles.month, className)}>
      <table className={styles.table}>
        <caption className={styles.title}>{getMonthName(year, month)}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <th key={weekday.short} scope="col" abbr={weekday.full} className={styles.weekday}>
                {weekday.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => {
                if (day === null) {
                  return <td key={`empty-${dayIndex}`} />;
                }
                const type = dayTypes[day] ?? getDefaultDayType(year, month, day);
                const label = DAY_TYPE_LABEL[type];
                return (
                  <td key={day} className={cn(styles.day, styles[type])}>
                    {day}
                    {label && <span className={styles.visuallyHidden}>, {label}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
