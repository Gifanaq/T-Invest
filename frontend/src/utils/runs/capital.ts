import type { Result } from '@/types';

import { groupDigits } from '../format/groupDigits';

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const signedRubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  signDisplay: 'exceptZero',
});

export function capitalSummary({ initialCapital, finalCapital }: Result) {
  if (finalCapital == null) {
    return { equity: groupDigits(rubles.format(initialCapital)) + ' → —', profit: '—' };
  }
  return {
    equity:
      groupDigits(rubles.format(initialCapital)) + ' → ' + groupDigits(rubles.format(finalCapital)),
    profit: groupDigits(signedRubles.format(finalCapital - initialCapital)),
  };
}
