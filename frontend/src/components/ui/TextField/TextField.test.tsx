import { render, screen } from '@testing-library/react';

import { TextField } from './TextField';

describe('TextField', () => {
  it('links the label, hint and error to the input', () => {
    render(<TextField label="Инструменты" hint="Тикеры через запятую" error="Укажите тикер" />);
    const input = screen.getByLabelText('Инструменты');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Укажите тикер Тикеры через запятую');
  });
});
