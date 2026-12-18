import { Button } from './Button.jsx';
import styles from './States.module.css';

export function Loading({ label = 'Loading' }) {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.bar} aria-hidden="true" />
      <span className="visually-hidden">{label}…</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className={styles.error} role="alert">
      <h2>{error?.status === 404 ? 'Not found' : 'This didn’t load'}</h2>
      <p>{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
      {error?.status === 404 && <Button to="/">Back to the ledger</Button>}
    </div>
  );
}

/** An empty list is an invitation to act, so it always offers the next step. */
export function EmptyState({ title, children, action }) {
  return (
    <div className={styles.empty}>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
