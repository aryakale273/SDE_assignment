import styles from './Logo.module.css';

export function Logo({ inverted = false }) {
  return (
    <span className={`${styles.logo} ${inverted ? styles.inverted : ''}`}>
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" className={styles.mark}>
        <path d="M7 25c1.5-9 6.5-15.5 17-18.5 1.6-.4 2.3 1.4.9 2.2C17.6 12.5 13 17.6 10.6 25.3c-.5 1.6-3.9 1.4-3.6-.3z" />
      </svg>
      Boomerang
    </span>
  );
}
