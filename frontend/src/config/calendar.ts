export const TRADING_SESSIONS = {
  opening: { name: 'Аукцион открытия', hours: '09:50–10:00' },
  main: { name: 'Основная сессия', hours: '10:00–18:40' },
  closing: { name: 'Аукцион закрытия', hours: '18:40–18:50' },
  evening: { name: 'Вечерняя сессия', hours: '19:05–23:50' },
} as const;
