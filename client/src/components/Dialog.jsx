import { useEffect, useRef } from 'react';
import styles from './Dialog.module.css';

/**
 * Modal built on the native <dialog> element, which gives us focus trapping, Esc to close
 * and an accessible modal role for free.
 */
export function Dialog({ open, title, description, onClose, children, width = 480 }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal?.();
    if (!open && dialog.open) dialog.close?.();
  }, [open]);

  // Keyboard users close with Esc (native <dialog> behaviour); the click handler only adds
  // "click the backdrop to close" for mouse users.
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={styles.dialog}
      style={{ '--dialog-width': `${width}px` }}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (event.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className={styles.body}>
          <header className={styles.header}>
            <h2 id="dialog-title" className={styles.title}>
              {title}
            </h2>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          {description && <p className={styles.description}>{description}</p>}
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Right-aligned row of buttons at the bottom of a dialog form. */
export function DialogActions({ children }) {
  return <div className={styles.actions}>{children}</div>;
}
