function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}.${month}.${year}`;
}

export function formatResearchPeriod(from: string, to: string) {
  return from && to ? `${formatDate(from)} — ${formatDate(to)}` : '—';
}
