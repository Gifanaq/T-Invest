import { useRef, useState, type SubmitEvent } from 'react';
import { Link, useLocation } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { ROUTES } from '@/config/routes';
import type { CredentialsRequest } from '@/types';

import styles from './AuthForm.module.css';

type AuthMode = 'login' | 'register';
type FieldErrors = Partial<Record<'login' | 'password' | 'confirmation', string>>;

interface AuthFormProps {
  mode: AuthMode;
  error: string | null;
  onSubmit: (credentials: CredentialsRequest) => Promise<void>;
}

function initialLogin(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'login' in state &&
    typeof state.login === 'string'
  ) {
    return state.login;
  }
  return '';
}

function validateCredentials(login: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[a-z0-9_.-]{3,50}$/.test(login)) {
    errors.login = '3 - 50 символов: латинские буквы, цифры, точка, дефис или подчёркивание.';
  }
  if (password.length < 8 || password.length > 128) {
    errors.password = 'Пароль должен содержать от 8 до 128 символов.';
  }
  return errors;
}

export function AuthForm({ mode, error, onSubmit }: AuthFormProps) {
  const location = useLocation();
  const isRegister = mode === 'register';
  const [login, setLogin] = useState(() => initialLogin(location.state));
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [validation, setValidation] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const [requestFailed, setRequestFailed] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;

    const normalizedLogin = login.trim().toLowerCase();
    const next = validateCredentials(normalizedLogin, password);
    if (isRegister && password !== confirmation) next.confirmation = 'Пароли не совпадают.';
    setValidation(next);
    setRequestFailed(false);
    if (Object.keys(next).length > 0) return;

    submitting.current = true;
    setPending(true);
    try {
      await onSubmit({ login: normalizedLogin, password });
    } catch {
      setRequestFailed(true);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  const linkState = {
    ...(typeof location.state === 'object' && location.state !== null ? location.state : {}),
    login,
  };

  return (
    <Card as="section" className={styles.card}>
      <div className={styles.brand}>
        <Icon pixelSize={3} />
        <span>PIXELTRADER</span>
      </div>
      <h1 className={styles.title}>{isRegister ? 'Регистрация' : 'Вход в систему'}</h1>
      <form className={styles.form} onSubmit={submit} noValidate aria-busy={pending}>
        <TextField
          label="Логин"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={login}
          onChange={(event) => {
            setLogin(event.target.value);
            setValidation((previous) => ({ ...previous, login: undefined }));
            setRequestFailed(false);
          }}
          error={validation.login}
          disabled={pending}
        />
        <TextField
          label="Пароль"
          type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          required
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setValidation((previous) => ({ ...previous, password: undefined }));
            setRequestFailed(false);
          }}
          error={validation.password}
          disabled={pending}
        />
        {isRegister && (
          <TextField
            label="Повторите пароль"
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setValidation((previous) => ({ ...previous, confirmation: undefined }));
              setRequestFailed(false);
            }}
            error={validation.confirmation}
            disabled={pending}
          />
        )}
        {requestFailed && (
          <p className={styles.error} role="alert">
            {error ?? 'Не удалось выполнить запрос. Попробуйте ещё раз.'}
          </p>
        )}
        <Button type="submit" raised disabled={pending} className={styles.submit}>
          {pending ? 'Подождите...' : isRegister ? 'Зарегистрироваться' : 'Войти'}
        </Button>
      </form>
      <p className={styles.switch}>
        {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
        {pending ? (
          <span>{isRegister ? 'Войти' : 'Создать аккаунт'}</span>
        ) : (
          <Link to={isRegister ? ROUTES.login : ROUTES.register} state={linkState}>
            {isRegister ? 'Войти' : 'Создать аккаунт'}
          </Link>
        )}
      </p>
    </Card>
  );
}
