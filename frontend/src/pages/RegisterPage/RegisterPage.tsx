import { AuthForm } from '@/components/common/AuthForm';
import { useAuth } from '@/hooks';

export function RegisterPage() {
  const { register, error } = useAuth();

  return <AuthForm mode="register" error={error} onSubmit={register} />;
}
