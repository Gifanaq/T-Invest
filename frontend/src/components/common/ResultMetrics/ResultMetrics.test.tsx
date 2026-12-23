import { render, screen } from '@testing-library/react';
import { ResultMetrics } from './ResultMetrics';
import s from './ResultMetrics.module.css';
import { makeRunDetail } from '../../../../tests/apiFixtures';
import { toResult } from '@/utils/toResult';
const result = toResult(makeRunDetail({ final_equity: '950000' }));
if (!result) throw new Error('Missing fixture');

it('shows five summary cards and keeps additional metrics in the report data', () => {
  render(<ResultMetrics result={result} />);
  expect(screen.getByText('комиссия + проскальзывание')).toBeInTheDocument();
  expect(screen.queryByText('Сделок')).not.toBeInTheDocument();
  expect(result.metrics).toHaveLength(9);
});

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
