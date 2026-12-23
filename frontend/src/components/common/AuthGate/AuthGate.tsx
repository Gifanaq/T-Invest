import { Navigate, Outlet, useLocation } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks';

import styles from './AuthGate.module.css';

interface AuthGateProps {
  mode: 'guest' | 'protected';
}

function getReturnPath(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return ROUTES.home;
  }
  const { from } = state;
  if (
    typeof from !== 'string' ||
    !from.startsWith('/') ||
    from.startsWith('//') ||
    from.includes('\\')
  ) {
    return ROUTES.home;
  }

  const path = from.split(/[?#]/)[0]?.replace(/\/+$/, '').toLowerCase();
  return path === ROUTES.login || path === ROUTES.register ? ROUTES.home : from;
}

export function AuthGate({ mode }: AuthGateProps) {
  const { status, error, retrySession } = useAuth();
  const location = useLocation();

  if (status === 'loading' || status === 'error') {
    return (
      <main className={styles.page}>
        <Card className={styles.card}>
          {status === 'loading' ? (
            <p role="status">Проверяем сессию...</p>
          ) : (
            <>
              <h1 className={styles.title}>Не удалось подключиться</h1>
              <p role="alert">{error ?? 'Попробуйте повторить запрос.'}</p>
              <Button raised onClick={() => void retrySession()}>
                Повторить
              </Button>
            </>
          )}
        </Card>
      </main>
    );
  }

  if (mode === 'protected' && status === 'unauthenticated') {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to={ROUTES.login} replace state={{ from }} />;
  }

  if (mode === 'guest' && status === 'authenticated') {
    return <Navigate to={getReturnPath(location.state)} replace />;
  }

  return <Outlet />;
}
