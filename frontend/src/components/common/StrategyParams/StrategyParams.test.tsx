import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDefaultResearchValues } from '@/pages/ResearchPage/validation.ts';

import { StrategyParams } from './StrategyParams';

describe('StrategyParams', () => {
  it('renders MA Crossover inputs and emits changes', async () => {
    const onChange = vi.fn();
    render(
      <StrategyParams
        values={{ ...createDefaultResearchValues('moex-v12'), strategy: 'ma_crossover' }}
        errors={{}}
        onChange={onChange}
      />,
    );

    const shortInput = screen.getByLabelText('Короткая MA, дней');
    expect(shortInput).toHaveValue('20');
    expect(screen.getByLabelText('Длинная MA, дней')).toHaveValue('50');

    await userEvent.type(shortInput, 'a5');
    expect(onChange).toHaveBeenLastCalledWith('shortMa', '205');
  });

  it('renders Mean Reversion inputs', () => {
    render(
      <StrategyParams
        values={{ ...createDefaultResearchValues('moex-v12'), strategy: 'mean_reversion' }}
        errors={{}}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Окно среднего, дней')).toBeInTheDocument();
    expect(screen.getByLabelText('Порог отклонения, σ')).toBeInTheDocument();
  });

  it('renders allocation input for Buy & Hold', () => {
    render(
      <StrategyParams
        values={{ ...createDefaultResearchValues('moex-v12'), strategy: 'buy_and_hold' }}
        errors={{}}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Доля капитала, %')).toHaveValue('100');
    expect(screen.getByLabelText('Доля капитала, %')).toHaveAccessibleDescription('0,01 - 100%');
  });
});
