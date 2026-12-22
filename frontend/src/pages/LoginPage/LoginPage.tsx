import { AuthForm } from '@/components/common/AuthForm';
import { useAuth } from '@/hooks';

import styles from './LoginPage.module.css';

export function LoginPage() {
  const { login, error } = useAuth();

  return (
    <main className={styles.page}>
      <AuthForm mode="login" error={error} onSubmit={login} />
    </main>
  );
}
