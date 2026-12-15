import type { Result } from '@/types';

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const signedRubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  signDisplay: 'exceptZero',
});

export function capitalSummary({ initialCapital, finalCapital }: Result) {
  return {
    equity: rubles.format(initialCapital) + ' → ' + rubles.format(finalCapital),
    profit: signedRubles.format(finalCapital - initialCapital),
  };
}
