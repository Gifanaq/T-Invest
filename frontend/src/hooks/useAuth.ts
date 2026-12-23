import { createContext, useContext } from 'react';
import type { CredentialsRequest, UserResponse } from '@/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthContextValue {
  status: AuthStatus;
  user: UserResponse | null;
  error: string | null;
  login(credentials: CredentialsRequest): Promise<void>;
  register(credentials: CredentialsRequest): Promise<void>;
  logout(): Promise<void>;
  retrySession(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
