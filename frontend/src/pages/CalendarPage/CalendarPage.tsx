import { useState } from 'react';

import { MonthCalendar } from '@/components/common/MonthCalendar';
import type { DayType } from '@/types';

import styles from './CalendarPage.module.css';

const YEARS = [2020, 2021, 2022, 2023, 2024] as const;
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const HOLIDAYS_BY_YEAR: Partial<Record<number, Partial<Record<number, number[]>>>> = {
  2024: {
    1: [1, 2, 7],
    2: [23],
    3: [8],
    5: [1, 9],
    6: [12],
    11: [4],
    12: [31],
  },
};

const SESSIONS = [
  { name: 'Аукцион открытия', hours: '09:50–10:00' },
  { name: 'Основная сессия', hours: '10:00–18:40' },
  { name: 'Аукцион закрытия', hours: '18:40–18:50' },
  { name: 'Вечерняя сессия', hours: '19:05–23:50' },
];

function getHolidayDayTypes(year: number, month: number): Partial<Record<number, DayType>> {
  const dayTypes: Partial<Record<number, DayType>> = {};

  for (const day of HOLIDAYS_BY_YEAR[year]?.[month] ?? []) {
    dayTypes[day] = 'holiday';
  }

  return dayTypes;
}

function getTradingDaysCount(year: number): number {
  let count = 0;

  for (let month = 1; month <= 12; month += 1) {
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const holidays = HOLIDAYS_BY_YEAR[year]?.[month] ?? [];

    for (let day = 1; day <= daysInMonth; day += 1) {
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      if (weekday !== 0 && weekday !== 6 && !holidays.includes(day)) {
        count += 1;
      }
    }
  }

  return count;
}

export function CalendarPage() {
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const tradingDays = getTradingDaysCount(selectedYear);

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Календарь</h1>
          <p className={styles.description}>
            Торговые и неторговые дни Мосбиржи, время сессий — МСК
          </p>
        </div>
        <div className={styles.yearSelector} role="group" aria-label="Год">
          {YEARS.map((year) => (
            <button
              key={year}
              type="button"
              className={year === selectedYear ? styles.selectedYear : styles.year}
              aria-pressed={year === selectedYear}
              onClick={() => setSelectedYear(year)}
            >
              {year}
            </button>
          ))}
        </div>
      </header>

      <div className={styles.legend} aria-label="Условные обозначения календаря">
        <span className={styles.legendItem}>
          <span className={`${styles.legendMarker} ${styles.tradingMarker}`} aria-hidden="true" />
          Торговый день
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendMarker} ${styles.weekendMarker}`} aria-hidden="true" />
          Выходной
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendMarker} ${styles.holidayMarker}`} aria-hidden="true" />
          Праздник
        </span>
        <p className={styles.tradingDays}>
          Торговых дней в {selectedYear}: {tradingDays}
        </p>
      </div>

      <div className={styles.content}>
        <div className={styles.months}>
          {MONTHS.map((month) => (
            <MonthCalendar
              key={`${selectedYear}-${month}`}
              year={selectedYear}
              month={month}
              dayTypes={getHolidayDayTypes(selectedYear, month)}
            />
          ))}
        </div>

        <aside className={styles.sessions} aria-labelledby="trading-sessions-title">
          <h2 id="trading-sessions-title" className={styles.sessionsTitle}>
            Сессии дня
          </h2>
          <dl className={styles.sessionList}>
            {SESSIONS.map((session) => (
              <div key={session.name} className={styles.session}>
                <dt>{session.name}</dt>
                <dd>{session.hours}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.timezone}>Время — МСК (UTC+3)</p>
        </aside>
      </div>
    </section>
  );
}
