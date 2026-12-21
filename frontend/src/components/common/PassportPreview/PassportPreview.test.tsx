import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PassportPreview } from './PassportPreview';

describe('PassportPreview', () => {
  it('renders passport fields, seed input, and launch button', async () => {
    const onSeedChange = vi.fn();
    render(
      <form>
        <PassportPreview
          fields={[
            { label: 'Стратегия', value: 'MA Crossover (20/50)' },
            { label: 'Данные', value: 'moex-v12' },
          ]}
          seed="42"
          onSeedChange={onSeedChange}
        />
      </form>,
    );

    expect(screen.getByText('Паспорт запуска')).toBeInTheDocument();
    expect(screen.getByText('MA Crossover (20/50)')).toBeInTheDocument();
    expect(screen.getByText('moex-v12')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Seed'), '7');
    expect(onSeedChange).toHaveBeenCalledWith('427');
    expect(screen.getByRole('button', { name: /Запустить/ })).toBeInTheDocument();
  });

  it('keeps parenthesized Mean Reversion parameters together', () => {
    render(
      <form>
        <PassportPreview
          fields={[{ label: 'Стратегия', value: 'Mean Reversion (20д, 2,0σ)' }]}
          seed="42"
          onSeedChange={vi.fn()}
        />
      </form>,
    );

    const value = screen.getByText('Mean Reversion (20д, 2,0σ)');
    expect(value.textContent).toBe('Mean Reversion (20д,\u00A02,0σ)');
  });
});
