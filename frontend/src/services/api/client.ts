import axios, { CanceledError, type AxiosRequestConfig } from 'axios';

import { env } from '@/config/env';

import { getAccessToken, getSessionVersion, isSessionTransitioning } from './accessToken';
import { normalizeApiError } from './errors';
import { refreshSession } from './refresh';

declare module 'axios' {
  interface AxiosRequestConfig {
    _retry?: boolean;
    _sessionVersion?: number;
    _accessToken?: string | null;
  }
}

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 15_000,
});

const authEndpoints = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);

apiClient.interceptors.request.use((config) => {
  if (config._sessionVersion !== undefined && config._sessionVersion !== getSessionVersion()) {
    throw new CanceledError('Session changed');
  }
  const token = getAccessToken();
  config._sessionVersion = getSessionVersion();
  config._accessToken = token;

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  } else {
    config.headers.delete('Authorization');
  }
  return config;
});

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || axios.isCancel(error)) throw error;

  const config = error.config;
  const path = config?.url?.split('?')[0];
  if (
    error.response?.status !== 401 ||
    !config ||
    config._retry ||
    (path !== undefined && authEndpoints.has(path))
  ) {
    throw error;
  }

  if (
    config.signal?.aborted ||
    isSessionTransitioning() ||
    config._sessionVersion !== getSessionVersion()
  ) {
    throw new CanceledError('Session changed');
  }

  config._retry = true;
  // Another request may already have renewed this token.
  if (!getAccessToken() || config._accessToken === getAccessToken()) {
    await refreshSession();
  }

  if (
    config.signal?.aborted ||
    isSessionTransitioning() ||
    config._sessionVersion !== getSessionVersion()
  ) {
    throw new CanceledError('Session changed');
  }
  return apiClient.request(config);
});

export async function apiRequest<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  try {
    const response = await apiClient.request<T>({ ...config, url: path });
    if (response.status === 204) return undefined as T;
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
