import { render, screen } from '@testing-library/react';
import { ChartLegend } from './ChartLegend';

it('labels the series', () => {
  render(<ChartLegend items={[['Equity', 'currentColor']]} />);
  expect(screen.getByText('Equity')).toBeInTheDocument();
});
