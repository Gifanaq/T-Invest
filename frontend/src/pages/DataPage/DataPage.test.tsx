import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { DataPage } from './DataPage';

describe('DataPage', () => {
  it('makes the chosen version active', async () => {
    render(<DataPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Выбрать версию moex-v11' }));

    expect(screen.getAllByText('активная')).toHaveLength(1);
    const row = screen.getByRole('row', { name: /moex-v11/ });
    expect(within(row).getByText('активная')).toBeInTheDocument();
  });
});
