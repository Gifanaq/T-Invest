import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RadioCardGroup } from './RadioCardGroup';

describe('RadioCardGroup', () => {
  it('calls onChange with the chosen value', async () => {
    const onChange = vi.fn();
    render(
      <RadioCardGroup
        legend="Источник"
        name="source"
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value="a"
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});
