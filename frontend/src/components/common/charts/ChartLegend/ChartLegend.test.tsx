import { render, screen } from '@testing-library/react';

import { ChartLegend } from './ChartLegend';

it('shows trade directions only when markers are enabled', () => {
  const { rerender } = render(<ChartLegend items={[]} trades />);
  expect(screen.getByText('Покупка')).toBeInTheDocument();
  expect(screen.getByText('Продажа')).toBeInTheDocument();
  rerender(<ChartLegend items={[]} />);
  expect(screen.queryByText('Покупка')).not.toBeInTheDocument();
  expect(screen.queryByText('Продажа')).not.toBeInTheDocument();
});

it('labels the series', () => {
  render(<ChartLegend items={[['Equity', 'currentColor']]} />);
  expect(screen.getByText('Equity')).toBeInTheDocument();
});
