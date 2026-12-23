import type { AuthResponse, CredentialsRequest, UserResponse } from '@/types';

import { clearAccessToken, setAccessToken, setSessionTransitioning } from './accessToken';
import { apiRequest } from './client';
import { ApiError } from './errors';
import { waitForRefresh } from './refresh';

async function authenticate(path: string, credentials: CredentialsRequest): Promise<AuthResponse> {
  setSessionTransitioning(true);
  try {
    await waitForRefresh();
    clearAccessToken();
    const response = await apiRequest<AuthResponse>(path, { method: 'POST', data: credentials });
    setAccessToken(response.access_token);
    return response;
  } finally {
    setSessionTransitioning(false);
  }
}

export function login(credentials: CredentialsRequest): Promise<AuthResponse> {
  return authenticate('/auth/login', credentials);
}

export function register(credentials: CredentialsRequest): Promise<AuthResponse> {
  return authenticate('/auth/register', credentials);
}

export async function logout(): Promise<void> {
  setSessionTransitioning(true);
  try {
    await waitForRefresh();
    try {
      await apiRequest<undefined>('/auth/logout', { method: 'POST' });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    clearAccessToken();
  } finally {
    setSessionTransitioning(false);
  }
}

export function getCurrentUser(): Promise<UserResponse> {
  return apiRequest('/auth/me');
}
