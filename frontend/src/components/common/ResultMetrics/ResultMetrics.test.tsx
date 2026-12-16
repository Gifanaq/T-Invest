import { render, screen } from '@testing-library/react';
import { ResultMetrics } from './ResultMetrics';
import s from './ResultMetrics.module.css';
import { results } from '@/mocks';
const result = results.find((item) => item.id === 'R-0041');
if (!result) throw new Error('Missing fixture');

it('shows negative returns and losses in red', () => {
  render(
    <ResultMetrics
      result={{
        ...result,
        finalCapital: 950000,
        metrics: [{ label: 'Доходность', value: '−5,00 %', hint: 'с учётом издержек' }],
      }}
    />,
  );
  expect(screen.getByText('−5,00 %')).toHaveClass(String(s.red));
  expect(screen.getByText(/Убыток/)).toHaveClass(String(s.red));
});
