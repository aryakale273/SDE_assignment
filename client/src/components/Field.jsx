import { useId } from 'react';
import styles from './Field.module.css';

/**
 * A labelled form control with an optional hint and error message. The input is passed as
 * a render function so it receives the right id and aria attributes:
 *
 *   <Field label="Name" error={errors.name}>{(props) => <input {...props} />}</Field>
 */
export function Field({ label, hint, error, children, className = '' }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children({
        id,
        className: `${styles.control} ${error ? styles.invalid : ''}`,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

/** Banner for errors that don't belong to one field (network down, conflicts). */
export function FormError({ children }) {
  if (!children) return null;
  return (
    <p className={styles.formError} role="alert">
      {children}
    </p>
  );
}
