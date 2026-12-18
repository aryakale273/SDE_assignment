import styles from './Stamp.module.css';

/**
 * A rubber-stamp mark, the app's signature element. Tone carries meaning:
 * "out" (blue), "soon" (amber), "overdue" (red), "returned" (green).
 * `pressed` plays a one-off stamping animation, used right after "Mark returned".
 */
export function Stamp({ tone = 'out', size = 'md', pressed = false, children, className = '' }) {
  return (
    <span className={`${styles.stamp} ${styles[tone]} ${styles[size]} ${pressed ? styles.pressed : ''} ${className}`}>
      <span className={styles.text}>{children}</span>
    </span>
  );
}
