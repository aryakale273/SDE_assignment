import { useState } from 'react';
import { loansApi } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { CONDITIONS } from '../utils/categories.js';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { Field, FormError } from './Field.jsx';
import styles from './Forms.module.css';

/** Confirms a return and records the condition it came back in. Open when `loan` is set. */
export function ReturnDialog({ loan, onClose, onReturned }) {
  const toast = useToast();
  const [condition, setCondition] = useState('good');
  const [returnNote, setReturnNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setCondition('good');
    setReturnNote('');
    setError('');
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await loansApi.markReturned(loan._id, { condition, returnNote });
      toast(`Marked ${loan.item?.name} as returned`, 'success');
      setCondition('good');
      setReturnNote('');
      onReturned();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={Boolean(loan)}
      title="Mark as returned"
      description={loan && `${loan.item?.name} is back from ${loan.person?.name}.`}
      onClose={close}
    >
      <form className={styles.form} onSubmit={submit}>
        <fieldset className={styles.choices}>
          <legend className={styles.legend}>What condition is it in?</legend>
          {CONDITIONS.map((option) => (
            // The label's text is inside the nested <strong>, which the linter can't see.
            // eslint-disable-next-line jsx-a11y/label-has-associated-control
            <label key={option.value} className={styles.choice}>
              <input
                type="radio"
                name="condition"
                value={option.value}
                checked={condition === option.value}
                onChange={() => setCondition(option.value)}
              />
              <span>
                <strong>{option.label}</strong>
                <small>{option.hint}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <Field label="Note (optional)">
          {(props) => (
            <input
              {...props}
              value={returnNote}
              maxLength={300}
              placeholder="e.g. Cover is a bit bent"
              onChange={(e) => setReturnNote(e.target.value)}
            />
          )}
        </Field>
        <FormError>{error}</FormError>
        <DialogActions>
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" variant="primary" busy={busy}>
            Mark returned
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
