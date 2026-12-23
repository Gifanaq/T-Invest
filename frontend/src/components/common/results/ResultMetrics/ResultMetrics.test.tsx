import { render, screen } from '@testing-library/react';

import { toResult } from '@/utils/mappers';

import { makeRunDetail } from '../../../../../tests/apiFixtures';
import { ResultMetrics } from './ResultMetrics';
import s from './ResultMetrics.module.css';

const result = toResult(makeRunDetail({ final_equity: '950000' }));
if (!result) throw new Error('Missing fixture');

it('shows six summary cards and keeps additional metrics in the report data', () => {
  render(<ResultMetrics result={result} />);
  expect(screen.getByText('Прибыльных сделок')).toBeInTheDocument();
  expect(screen.getByText('среди закрытых сделок').parentElement).toHaveTextContent('—');
  expect(screen.getByText('комиссия + проскальзывание')).toBeInTheDocument();
  expect(screen.queryByText('Сделок')).not.toBeInTheDocument();
  expect(result.metrics).toHaveLength(9);
});

it.each([
  ['0.00', '0,00%'],
  ['57.14', '57,14%'],
])('shows the reported win rate of %s', (winRate, expected) => {
  const report = toResult(makeRunDetail({ win_rate_pct: winRate }));
  if (!report) throw new Error('Missing fixture');
  render(<ResultMetrics result={report} />);
  expect(screen.getByText('среди закрытых сделок').parentElement).toHaveTextContent(expected);
});

it('shows negative returns and losses in red', () => {
  render(
    <ResultMetrics
      result={{
        ...result,
        finalCapital: 950000,
        metrics: [{ label: 'Доходность', value: '−5,00%', hint: 'с учётом издержек' }],
      }}
    />,
  );
  expect(screen.getByText('−5,00%')).toHaveClass(String(s.red));
  expect(screen.getByText(/Убыток/)).toHaveClass(String(s.red));
});
