import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';

import { AuthContext, type AuthContextValue } from '@/hooks';

import { AuthGate } from './AuthGate';

function LocationState() {
  const { pathname, search, hash, state } = useLocation();
  return <p>{state?.from ?? pathname + search + hash}</p>;
}

function renderGate(
  status: AuthContextValue['status'],
  initialEntries: NonNullable<Parameters<typeof createMemoryRouter>[1]>['initialEntries'],
) {
  const retrySession = vi.fn().mockResolvedValue(undefined);
  const auth: AuthContextValue = {
    status,
    user: status === 'authenticated' ? { user_id: 'user-id', login: 'test' } : null,
    error: status === 'error' ? 'Сервер недоступен' : null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    retrySession,
  };
  const router = createMemoryRouter(
    [
      {
        element: <AuthGate mode="guest" />,
        children: [{ path: '/login', element: <LocationState /> }],
      },
      {
        element: <AuthGate mode="protected" />,
        children: [
          { path: '/', element: <p>Дашборд</p> },
          { path: '/results/:id', element: <LocationState /> },
        ],
      },
    ],
    { initialEntries },
  );
  render(
    <AuthContext.Provider value={auth}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return { router, retrySession };
}

describe('AuthGate', () => {
  it('remembers the full protected destination for a guest', async () => {
    const { router } = renderGate('unauthenticated', ['/results/test?tab=trades#table']);
    expect(await screen.findByText('/results/test?tab=trades#table')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('restores a protected destination after sign-in', async () => {
    const { router } = renderGate('authenticated', [
      { pathname: '/login', state: { from: '/results/test?tab=trades#table' } },
    ]);
    expect(await screen.findByText('/results/test?tab=trades#table')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/results/test');
  });

  it('ignores a non-local destination', async () => {
    renderGate('authenticated', [{ pathname: '/login', state: { from: '//example.com' } }]);
    expect(await screen.findByText('Дашборд')).toBeInTheDocument();
  });

  it('waits for session restoration before rendering protected content', () => {
    renderGate('loading', ['/']);
    expect(screen.getByRole('status')).toHaveTextContent('Проверяем сессию');
    expect(screen.queryByText('Дашборд')).not.toBeInTheDocument();
  });

  it('allows retrying a failed session check', async () => {
    const { retrySession } = renderGate('error', ['/']);
    expect(screen.getByRole('alert')).toHaveTextContent('Сервер недоступен');
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(retrySession).toHaveBeenCalledOnce();
  });
});
