import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { STRATEGY_OPTIONS } from '@/pages/ResearchPage/validation.ts';

import { StrategySelector } from './StrategySelector';

describe('StrategySelector', () => {
  it('renders all three strategies and calls onChange on selection', async () => {
    const onChange = vi.fn();
    render(
      <StrategySelector options={STRATEGY_OPTIONS} value="ma_crossover" onChange={onChange} />,
    );

    expect(screen.getByRole('radio', { name: /MA Crossover/ })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /Mean Reversion/ }));

    expect(onChange).toHaveBeenCalledWith('mean_reversion');
  });
});
