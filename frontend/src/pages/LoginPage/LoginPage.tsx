import { AuthForm } from '@/components/common/AuthForm';
import { useAuth } from '@/hooks';

export function LoginPage() {
  const { login, error } = useAuth();

  return <AuthForm mode="login" error={error} onSubmit={login} />;
}
