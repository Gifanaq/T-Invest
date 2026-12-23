import { Icon } from '@/components/ui/Icon';

import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <Icon className={styles.icon} />
      <p className={styles.text}>
        © {new Date().getFullYear()} PixelTrader · учебная исследовательская платформа
      </p>
    </footer>
  );
}
