import { render, screen } from '@testing-library/react';

import { DataLoadProgress } from './DataLoadProgress';

describe('DataLoadProgress', () => {
  it('shows the version, percent and details', () => {
    render(
      <DataLoadProgress
        versionName="moex-v13"
        percent={62}
        details="GMKN · 2023 — 3 из 5 инструментов"
      />,
    );
    expect(screen.getByText('Загрузка moex-v13')).toBeInTheDocument();
    expect(screen.getByText('62%')).toBeInTheDocument();
    expect(screen.getByText('GMKN · 2023 — 3 из 5 инструментов')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Загрузка moex-v13' })).toHaveAttribute(
      'aria-valuenow',
      '62',
    );
  });
});
