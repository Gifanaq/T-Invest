import { Link } from 'react-router';

import { ROUTES } from '@/config/routes';

import styles from './Header.module.css';

import { Icon } from '@/components/ui/Icon';

const navigation = [
  { label: 'Дашборд', active: true },
  { label: 'Данные', active: false },
  { label: 'Календарь', active: false },
  { label: 'Исследование', active: false },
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
            <Link
              key={item.label}
              to={ROUTES.home}
              className={item.active ? styles.activeLink : styles.link}
              aria-current={item.active ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
