import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type * as AxiosModule from 'axios';

import { apiRequest } from './client';
import { clearAccessToken, getAccessToken, setAccessToken } from './accessToken';
import { refreshSession } from './refresh';
import { login, logout } from './auth';
import { subscribeToSessionExpiry } from './sessionEvents';

const adapter = vi.hoisted(() => vi.fn());

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof AxiosModule>();
  const create = actual.default.create.bind(actual.default);
  vi.spyOn(actual.default, 'create').mockImplementation((config) => create({ ...config, adapter }));
  return actual;
});

const refreshed = {
  user_id: 'user-id',
  login: 'alice',
  access_token: 'fresh',
  token_type: 'bearer',
};

function response(config: InternalAxiosRequestConfig, data: unknown, status = 200): AxiosResponse {
  return { config, data, status, statusText: '', headers: {} };
}

function unauthorized(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError(
    'Unauthorized',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    response(config, { detail: 'Unauthorized' }, 401),
  );
}

describe('JWT request recovery', () => {
  beforeEach(() => {
    adapter.mockReset();
    clearAccessToken();
  });

  afterEach(() => {
    clearAccessToken();
  });

  it('shares an in-flight refresh and replays concurrent requests', async () => {
    setAccessToken('old');
    let refreshes = 0;
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh') {
        refreshes += 1;
        return response(config, refreshed);
      }
      if (config.headers.get('Authorization') === 'Bearer old') throw unauthorized(config);
      expect(config.headers.get('Authorization')).toBe('Bearer fresh');
      return response(config, config.url);
    });

    await expect(Promise.all([apiRequest('/datasets'), apiRequest('/runs')])).resolves.toEqual([
      '/datasets',
      '/runs',
    ]);
    expect(refreshes).toBe(1);
    expect(getAccessToken()).toBe('fresh');
  });

  it('reuses the newer token if a delayed 401 arrives after refresh', async () => {
    setAccessToken('old');
    let refreshes = 0;
    let rejectLate: (() => void) | undefined;
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh') {
        refreshes += 1;
        return response(config, refreshed);
      }
      if (config.headers.get('Authorization') === 'Bearer old') {
        if (config.url === '/late') {
          return new Promise<AxiosResponse>((_, reject) => {
            rejectLate = () => reject(unauthorized(config));
          });
        }
        throw unauthorized(config);
      }
      return response(config, 'ok');
    });

    const late = apiRequest('/late');
    await expect(apiRequest('/first')).resolves.toBe('ok');
    expect(rejectLate).toBeDefined();
    rejectLate?.();
    await expect(late).resolves.toBe('ok');
    expect(refreshes).toBe(1);
  });

  it('shares explicit session restoration in StrictMode', async () => {
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) =>
      response(config, refreshed),
    );
    const first = refreshSession();
    const second = refreshSession();
    expect(first).toBe(second);
    await expect(first).resolves.toEqual(refreshed);
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('keeps the session on a network failure during refresh', async () => {
    setAccessToken('old');
    const expired = vi.fn();
    const unsubscribe = subscribeToSessionExpiry(expired);
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh') throw new AxiosError('Offline', 'ERR_NETWORK');
      throw unauthorized(config);
    });
    try {
      await expect(apiRequest('/datasets')).rejects.toMatchObject({ status: null });
      expect(expired).not.toHaveBeenCalled();
      expect(getAccessToken()).toBe('old');
    } finally {
      unsubscribe();
    }
  });

  it('notifies expiry only once when refresh is unauthorized', async () => {
    setAccessToken('old');
    const expired = vi.fn();
    const unsubscribe = subscribeToSessionExpiry(expired);
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      throw unauthorized(config);
    });
    try {
      await Promise.allSettled([apiRequest('/datasets'), apiRequest('/runs')]);
      expect(expired).toHaveBeenCalledOnce();
      expect(getAccessToken()).toBeNull();
    } finally {
      unsubscribe();
    }
  });

  it('does not refresh rejected login requests', async () => {
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      throw unauthorized(config);
    });
    await expect(login({ login: 'alice', password: 'wrong-password' })).rejects.toMatchObject({
      status: 401,
    });
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('keeps the current token after a failed logout', async () => {
    setAccessToken('fresh');
    adapter.mockRejectedValue(new AxiosError('Offline', 'ERR_NETWORK'));
    await expect(logout()).rejects.toMatchObject({ status: null });
    expect(getAccessToken()).toBe('fresh');
  });

  it('does not refresh another request while logout is pending', async () => {
    setAccessToken('old');
    let finishLogout: (() => void) | undefined;
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/logout') {
        return new Promise<AxiosResponse>((resolve) => {
          finishLogout = () => resolve(response(config, undefined, 204));
        });
      }
      throw unauthorized(config);
    });

    const leaving = logout();
    await vi.waitFor(() => expect(finishLogout).toBeDefined());
    await expect(apiRequest('/datasets')).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    finishLogout?.();
    await leaving;
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBeNull();
  });
});
