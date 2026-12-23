import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { AuthContext, type AuthContextValue } from '@/hooks';
import {
  ApiError,
  clearAccessToken,
  login as apiLogin,
  logout as apiLogout,
  refreshSession,
  register as apiRegister,
  subscribeToSessionExpiry,
} from '@/services/api';
import { useDatasetStore } from '@/stores';
import type { AuthResponse, CredentialsRequest } from '@/types';
import { clearResearchRuns } from '@/utils/runs';

type AuthState = Pick<AuthContextValue, 'status' | 'user' | 'error'>;

const guestState: AuthState = { status: 'unauthenticated', user: null, error: null };

function toAuthenticated({ user_id, login }: AuthResponse): AuthState {
  return { status: 'authenticated', user: { user_id, login }, error: null };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null, error: null });
  const generation = useRef(0);
  const mounted = useRef(false);
  const mutationPending = useRef(false);
  const userId = state.user?.user_id;

  useEffect(() => {
    if (!userId) return;
    void useDatasetStore.getState().loadDatasets();
    return () => useDatasetStore.getState().reset();
  }, [userId]);

  const restore = useCallback(async () => {
    const id = ++generation.current;
    setState({ status: 'loading', user: null, error: null });
    try {
      const session = await refreshSession();
      if (mounted.current && generation.current === id) {
        setState(toAuthenticated(session));
      }
    } catch (error) {
      if (!mounted.current || generation.current !== id) return;
      if (error instanceof ApiError && error.status === 401) {
        clearResearchRuns();
        clearAccessToken();
        setState(guestState);
      } else {
        setState({ status: 'error', user: null, error: errorMessage(error) });
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const unsubscribe = subscribeToSessionExpiry(() => {
      generation.current += 1;
      clearResearchRuns();
      setState(guestState);
    });
    void restore();
    return () => {
      mounted.current = false;
      generation.current += 1;
      unsubscribe();
    };
  }, [restore]);

  const authenticate = useCallback(async (action: () => Promise<AuthResponse>) => {
    if (mutationPending.current) return;
    mutationPending.current = true;
    const id = ++generation.current;
    setState(guestState);
    try {
      const session = await action();
      if (mounted.current && generation.current === id) {
        clearResearchRuns();
        setState(toAuthenticated(session));
      }
    } catch (error) {
      if (mounted.current && generation.current === id) {
        setState({ ...guestState, error: errorMessage(error) });
      }
      throw error;
    } finally {
      mutationPending.current = false;
    }
  }, []);

  const login = useCallback(
    (credentials: CredentialsRequest) => authenticate(() => apiLogin(credentials)),
    [authenticate],
  );
  const register = useCallback(
    (credentials: CredentialsRequest) => authenticate(() => apiRegister(credentials)),
    [authenticate],
  );

  const logout = useCallback(async () => {
    if (mutationPending.current) return;
    mutationPending.current = true;
    const id = ++generation.current;
    setState((previous) => ({ ...previous, error: null }));
    try {
      await apiLogout();
      if (mounted.current && generation.current === id) {
        clearResearchRuns();
        setState(guestState);
      }
    } catch (error) {
      if (mounted.current && generation.current === id) {
        setState((previous) => ({ ...previous, error: errorMessage(error) }));
      }
      throw error;
    } finally {
      mutationPending.current = false;
    }
  }, []);

  const value: AuthContextValue = { ...state, login, register, logout, retrySession: restore };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
