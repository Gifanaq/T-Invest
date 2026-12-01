import { render } from '@testing-library/react';

import { Icon } from './Icon';

describe('Icon', () => {
  it('is hidden from assistive technologies', () => {
    const { container } = render(<Icon />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('scales the 11×8 grid by pixelSize', () => {
    const { container } = render(<Icon pixelSize={3} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '33');
    expect(svg).toHaveAttribute('height', '24');
  });
});
