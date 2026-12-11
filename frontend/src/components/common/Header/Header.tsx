import { Link, NavLink } from 'react-router';

import { Icon } from '@/components/ui/Icon';
import { ROUTES } from '@/config/routes';

import styles from './Header.module.css';

const navigation = [
  { label: 'Дашборд', to: ROUTES.home },
  { label: 'Данные', to: ROUTES.data },
  { label: 'Календарь', to: ROUTES.calendar },
  { label: 'Исследование', to: ROUTES.research },
] as const;

export function Header() {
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
      </div>
    </header>
  );
}
