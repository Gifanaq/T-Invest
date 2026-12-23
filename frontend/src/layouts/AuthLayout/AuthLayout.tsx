import { Outlet } from 'react-router';

import styles from './AuthLayout.module.css';

export function AuthLayout() {
  return (
    <main className={styles.page}>
      <Outlet />
    </main>
  );
}
