import { render } from '@testing-library/react';
import { PixelIcon } from './PixelIcon';

it('mirrors the previous arrow and hides it from screen readers', () => {
  const { container } = render(<PixelIcon name="previous" />);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('path')).toHaveAttribute(
    'transform',
    'translate(7 0) scale(-1 1)',
  );
});
