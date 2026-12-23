import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks';

import styles from './Header.module.css';

const navigation = [
  { label: 'Дашборд', to: ROUTES.home },
  { label: 'Данные', to: ROUTES.data },
  { label: 'Календарь', to: ROUTES.calendar },
  { label: 'Исследование', to: ROUTES.research },
] as const;

export function Header() {
  const { user, logout, error } = useAuth();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  const handleLogout = async () => {
    if (leaving) return;
    setLeaving(true);
    setLogoutFailed(false);
    try {
      await logout();
      void navigate(ROUTES.login, { replace: true });
    } catch {
      setLogoutFailed(true);
    } finally {
      setLeaving(false);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to={ROUTES.home} className={styles.logo} aria-label="PixelTrader — на главную">
          <Icon pixelSize={3} className={styles.logoIcon} />
          <span>PIXELTRADER</span>
        </Link>

        <nav className={styles.navigation} aria-label="Основная навигация">
          {navigation.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.to === ROUTES.home}
              className={({ isActive }) => (isActive ? styles.activeLink : styles.link)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className={styles.account}>
            <span className={styles.login} title={user.login}>
              {user.login}
            </span>
            <Button
              variant="secondary"
              onClick={() => void handleLogout()}
              disabled={leaving}
              className={styles.logout}
            >
              {leaving ? 'Выход...' : 'Выйти'}
            </Button>
            {logoutFailed && (
              <p role="alert" className={styles.accountError}>
                {error ?? 'Не удалось выйти. Попробуйте ещё раз.'}
              </p>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
