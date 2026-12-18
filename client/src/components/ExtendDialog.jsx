import { useState } from 'react';
import { loansApi } from '../api/index.js';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { addDaysISO, formatDate, todayISO } from '../utils/dates.js';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { Field } from './Field.jsx';
import styles from './Forms.module.css';

/** Moves a due date later. Open when `loan` is set. */
export function ExtendDialog({ loan, onClose }) {
  return (
    <Dialog
      open={Boolean(loan)}
      title="Extend the due date"
      description={loan && `Currently due ${formatDate(loan.dueAt)}.`}
      onClose={onClose}
      width={420}
    >
      {loan && <ExtendForm loan={loan} onClose={onClose} />}
    </Dialog>
  );
}

function ExtendForm({ loan, onClose }) {
  const { refresh } = useLedger();
  const toast = useToast();
  const currentDue = loan.dueAt.slice(0, 10);
  // Quick picks count from whichever is later: today or the current due date.
  const from = currentDue > todayISO() ? currentDue : todayISO();
  const [dueAt, setDueAt] = useState(addDaysISO(from, 7));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!dueAt || dueAt <= currentDue) return setError('Pick a date after the current due date.');
    if (dueAt < todayISO()) return setError('The new due date can’t be in the past.');
    setBusy(true);
    try {
      await loansApi.extend(loan._id, { dueAt });
      toast(`${loan.item?.name} is now due ${formatDate(dueAt)}`, 'success');
      onClose();
      refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="New due date" error={error}>
        {(props) => (
          <input
            {...props}
            type="date"
            value={dueAt}
            min={addDaysISO(currentDue, 1)}
            onChange={(e) => {
              setDueAt(e.target.value);
              setError('');
            }}
          />
        )}
      </Field>
      <div className={styles.chips} role="group" aria-label="Quick picks">
        {[
          ['+3 days', 3],
          ['+1 week', 7],
          ['+2 weeks', 14],
        ].map(([label, days]) => (
          <button key={days} type="button" className={styles.chip} onClick={() => setDueAt(addDaysISO(from, days))}>
            {label}
          </button>
        ))}
      </div>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" busy={busy}>
          Extend
        </Button>
      </DialogActions>
    </form>
  );
}
