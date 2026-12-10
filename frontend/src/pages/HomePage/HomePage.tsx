import { InfoCard } from '@/components/ui/InfoCard';
import { MonthCalendar } from '@/components/common/MonthCalendar';

export function HomePage() {
  return (
    <section>
      <h1>T-Invest</h1>
      <p>Событийная платформа проверки учебных стратегий.</p>
      <InfoCard
        label="Активная версия данных"
        value="moex-v12"
        description="загружена 14.10.2026 · 2020–2024"
        accent={true}
      />

      <MonthCalendar
        year={2024}
        month={2}
        dayTypes={{ 3: 'holiday', 1: 'weekend', 6: 'trading' }}
      />
    </section>
  );
}
