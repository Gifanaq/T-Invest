import axios, { CanceledError } from 'axios';

import { env } from '@/config/env';
import type { AuthResponse } from '@/types';

import { clearAccessToken, getSessionVersion, setAccessToken } from './accessToken';
import { ApiError, normalizeApiError } from './errors';
import { notifySessionExpired } from './sessionEvents';

const refreshClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 15_000,
});

let refreshPromise: Promise<AuthResponse> | null = null;

export function refreshSession(): Promise<AuthResponse> {
  if (refreshPromise) return refreshPromise;

  const version = getSessionVersion();
  refreshPromise = refreshClient
    .post<AuthResponse>('/auth/refresh')
    .then(({ data }) => {
      if (version !== getSessionVersion()) throw new CanceledError('Session changed');
      setAccessToken(data.access_token);
      return data;
    })
    .catch((error: unknown) => {
      if (version !== getSessionVersion()) throw new CanceledError('Session changed');
      const normalized = normalizeApiError(error);
      if (normalized instanceof ApiError && normalized.status === 401) {
        clearAccessToken();
        notifySessionExpired();
      }
      throw normalized;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export async function waitForRefresh(): Promise<void> {
  if (refreshPromise) {
    await refreshPromise.catch(() => undefined);
  }
}
