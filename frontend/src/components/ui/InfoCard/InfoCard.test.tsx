import { render, screen } from '@testing-library/react';

import { InfoCard } from './InfoCard';

describe('InfoCard', () => {
  it('shows label, value and description', () => {
    render(
      <InfoCard
        label="Активная версия данных"
        value="moex-v12"
        description="загружена 14.10.2026 · 2020–2024"
      />,
    );
    expect(screen.getByText('Активная версия данных')).toBeInTheDocument();
    expect(screen.getByText('moex-v12')).toBeInTheDocument();
    expect(screen.getByText('загружена 14.10.2026 · 2020–2024')).toBeInTheDocument();
  });

  it('works without a description', () => {
    render(<InfoCard label="Торговый календарь" value="2020–2024" />);
    expect(screen.getByText('2020–2024')).toBeInTheDocument();
    expect(screen.getAllByRole('definition')).toHaveLength(1);
  });
});
