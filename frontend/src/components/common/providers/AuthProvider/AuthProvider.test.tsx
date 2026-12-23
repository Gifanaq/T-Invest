import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthResponse } from '@/types';

const api = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshSession: vi.fn(),
  clearAccessToken: vi.fn(),
  subscribeToSessionExpiry: vi.fn(),
  Unauthorized: class extends Error {
    status = 401;
  },
}));
vi.mock('@/services/api', () => ({ ...api, ApiError: api.Unauthorized }));

import { AuthProvider } from './AuthProvider';
import { useAuth } from '@/hooks';

const session: AuthResponse = {
  user_id: 'u1',
  login: 'alice',
  access_token: 'token',
  token_type: 'bearer',
};
let expire = () => {};
function View() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="user">{auth.user?.login ?? ''}</span>
      <span data-testid="error">{auth.error ?? ''}</span>
      <button
        onClick={() => void auth.login({ login: 'alice', password: 'secret' }).catch(() => {})}
      >
        login
      </button>
      <button onClick={() => void auth.logout().catch(() => {})}>logout</button>
    </div>
  );
}
function mount() {
  return render(
    <AuthProvider>
      <View />
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.subscribeToSessionExpiry.mockImplementation((listener: () => void) => {
    expire = listener;
    return vi.fn();
  });
  api.refreshSession.mockRejectedValue(new api.Unauthorized());
});

describe('AuthProvider', () => {
  it('starts as guest after unauthorized restore', async () => {
    api.refreshSession.mockRejectedValue(new api.Unauthorized());
    mount();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated'));
    expect(api.clearAccessToken).toHaveBeenCalled();
  });

  it('restores a user from the refreshed session', async () => {
    api.refreshSession.mockResolvedValue(session);
    mount();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('alice'));
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
  });

  it('keeps guest state and shows an error when login fails', async () => {
    api.login.mockRejectedValue(new Error('bad credentials'));
    mount();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated'));
    await act(async () => {
      screen.getByText('login').click();
    });
    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('bad credentials'));
    expect(screen.getByTestId('user')).toBeEmptyDOMElement();
  });

  it('keeps the user authenticated when logout fails', async () => {
    api.refreshSession.mockResolvedValue(session);
    api.logout.mockRejectedValue(new Error('offline'));
    mount();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('alice'));
    await act(async () => {
      screen.getByText('logout').click();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('error')).toHaveTextContent('offline');
  });

  it('clears the user after successful logout and session expiry', async () => {
    api.refreshSession.mockResolvedValue(session);
    api.logout.mockResolvedValue(undefined);
    mount();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('alice'));
    await act(async () => {
      screen.getByText('logout').click();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    api.login.mockResolvedValue(session);
    await act(async () => {
      screen.getByText('login').click();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    await act(async () => {
      expire();
    });
    expect(screen.getByTestId('user')).toBeEmptyDOMElement();
    expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
  });
});
