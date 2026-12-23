import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { AuthForm } from './AuthForm';

function renderForm(
  onSubmit = vi.fn().mockResolvedValue(undefined),
  mode: 'login' | 'register' = 'login',
  error: string | null = null,
) {
  return {
    onSubmit,
    ...render(
      <MemoryRouter>
        <AuthForm mode={mode} error={error} onSubmit={onSubmit} />
      </MemoryRouter>,
    ),
  };
}

describe('AuthForm', () => {
  it('preserves the intended destination and entered login when switching forms', async () => {
    function RegisterDestination() {
      const { state } = useLocation();
      return <p>{state?.from + ' ' + state?.login}</p>;
    }

    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/results/test' } }]}>
        <Routes>
          <Route
            path="/login"
            element={<AuthForm mode="login" error={null} onSubmit={vi.fn()} />}
          />
          <Route path="/register" element={<RegisterDestination />} />
        </Routes>
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText('Логин'), 'alice');
    await userEvent.click(screen.getByRole('link', { name: 'Создать аккаунт' }));
    expect(await screen.findByText('/results/test alice')).toBeInTheDocument();
  });

  it('normalizes login and preserves password when submitting', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();
    await user.type(screen.getByLabelText('Логин'), '  Alice_1  ');
    await user.type(screen.getByLabelText('Пароль'), '  safe pass  ');
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ login: 'alice_1', password: '  safe pass  ' }),
    );
  });

  it('blocks invalid credentials', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();
    await user.type(screen.getByLabelText('Логин'), 'x');
    await user.type(screen.getByLabelText('Пароль'), 'short');
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByText(/3 - 50 символов/)).toBeInTheDocument();
    expect(screen.getByText(/от 8 до 128/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('blocks registration when passwords differ', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm(undefined, 'register');
    await user.type(screen.getByLabelText('Логин'), 'alice');
    await user.type(screen.getByLabelText('Пароль'), 'password123');
    await user.type(screen.getByLabelText('Повторите пароль'), 'password321');
    await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(await screen.findByText('Пароли не совпадают.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows request error and pending state, then recovers', async () => {
    let finish!: () => void;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const user = userEvent.setup();
    renderForm(onSubmit, 'login', 'Неверные данные');
    await user.type(screen.getByLabelText('Логин'), 'alice');
    await user.type(screen.getByLabelText('Пароль'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByRole('button', { name: 'Подождите...' })).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Войти' })).toBeEnabled());
    onSubmit.mockRejectedValueOnce(new Error('fail'));
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Неверные данные');
  });
});
