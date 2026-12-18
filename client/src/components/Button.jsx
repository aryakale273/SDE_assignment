import { Link } from 'react-router-dom';
import styles from './Button.module.css';

/**
 * variant: "primary" (blue, one per screen area), "secondary" (outlined), "quiet" (text-only),
 * "danger" (destructive). Pass `to` to render a router link that looks like a button.
 */
export function Button({ variant = 'secondary', size = 'md', to, className = '', busy = false, children, ...props }) {
  const classes = [styles.button, styles[variant], styles[size], className].join(' ');
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} disabled={busy || props.disabled} aria-busy={busy || undefined} {...props}>
      {children}
    </button>
  );
}
