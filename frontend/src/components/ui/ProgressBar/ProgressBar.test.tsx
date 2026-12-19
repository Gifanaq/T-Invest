import { render, screen } from '@testing-library/react';

import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('exposes progress to assistive technologies', () => {
    render(<ProgressBar value={62} label="Загрузка moex-v13" segments={16} />);
    const bar = screen.getByRole('progressbar', { name: 'Загрузка moex-v13' });
    expect(bar).toHaveAttribute('aria-valuenow', '62');
    expect(bar.children).toHaveLength(16);
  });

  it('clamps out-of-range values', () => {
    render(<ProgressBar value={140} label="Прогресс" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
});
