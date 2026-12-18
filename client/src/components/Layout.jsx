import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { Button } from './Button.jsx';
import { LendDialog } from './LendDialog.jsx';
import { Logo } from './Logo.jsx';
import styles from './Layout.module.css';

const NAV = [
  { to: '/', label: 'Ledger', end: true },
  { to: '/shelf', label: 'Shelf' },
  { to: '/people', label: 'People' },
];

/** Shell for signed-in screens: top bar with navigation and the global "Lend something" action. */
export function Layout() {
  const { user, signOut } = useAuth();
  const { openLend } = useLedger();

  return (
    <>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <header className={styles.bar}>
        <div className={styles.inner}>
          <NavLink to="/" className={styles.home} aria-label="Boomerang home">
            <Logo />
          </NavLink>
          <nav aria-label="Main" className={styles.nav}>
            {NAV.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className={styles.end}>
            <Button variant="primary" onClick={() => openLend()} aria-label="Lend something">
              <span className={styles.long}>Lend something</span>
              <span className={styles.short}>Lend</span>
            </Button>
            <span className={styles.user} title={user?.email}>
              {user?.name}
            </span>
            <Button variant="quiet" size="sm" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <LendDialog />
    </>
  );
}
