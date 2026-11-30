import { Link } from 'react-router';

import { ROUTES } from '@/config/routes';

import styles from './Header.module.css';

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
          <svg
            className={styles.logoIcon}
            viewBox="0 0 11 8"
            aria-hidden="true"
            shapeRendering="crispEdges"
          >
            <g fill="currentColor">
              <rect x="2" y="0" width="1" height="1" />
              <rect x="8" y="0" width="1" height="1" />
              <rect x="3" y="1" width="1" height="1" />
              <rect x="7" y="1" width="1" height="1" />
              <rect x="2" y="2" width="7" height="1" />
              <rect x="1" y="3" width="2" height="1" />
              <rect x="4" y="3" width="3" height="1" />
              <rect x="8" y="3" width="2" height="1" />
              <rect x="0" y="4" width="11" height="1" />
              <rect x="0" y="5" width="1" height="1" />
              <rect x="2" y="5" width="7" height="1" />
              <rect x="10" y="5" width="1" height="1" />
              <rect x="0" y="6" width="1" height="1" />
              <rect x="2" y="6" width="1" height="1" />
              <rect x="8" y="6" width="1" height="1" />
              <rect x="10" y="6" width="1" height="1" />
              <rect x="2" y="7" width="2" height="1" />
              <rect x="7" y="7" width="2" height="1" />
            </g>
          </svg>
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
