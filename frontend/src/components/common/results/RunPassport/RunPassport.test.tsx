import { render, screen } from '@testing-library/react';

import { RunPassport } from './RunPassport';

it('displays the run parameters', () => {
  render(<RunPassport passport={[{ label: 'Seed', value: '42' }]} />);
  expect(screen.getByText('42').tagName).toBe('DD');
});
