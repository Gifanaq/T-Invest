import { AuthForm } from '@/components/common/AuthForm';
import { useAuth } from '@/hooks';

import styles from './RegisterPage.module.css';

export function RegisterPage() {
  const { register, error } = useAuth();

  return (
    <main className={styles.page}>
      <AuthForm mode="register" error={error} onSubmit={register} />
    </main>
  );
}
