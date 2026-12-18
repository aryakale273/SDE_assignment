import { useEffect, useState } from 'react';
import { itemsApi, loansApi, peopleApi } from '../api/index.js';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { addDaysISO, formatDate, todayISO } from '../utils/dates.js';
import { NEW_PERSON, validateLend } from '../utils/validation.js';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { Field, FormError } from './Field.jsx';
import styles from './Forms.module.css';

const QUICK_PICKS = [
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

function emptyForm(preset = {}) {
  return {
    itemId: preset.itemId ?? '',
    personId: preset.personId ?? '',
    newPersonName: '',
    lentAt: todayISO(),
    dueAt: addDaysISO(todayISO(), 14),
    note: '',
  };
}

/**
 * The main workflow: pick an item that's on the shelf, pick (or add) a person, set a due date.
 * Opened from anywhere via `openLend({ itemId?, personId? })` in LedgerContext.
 */
export function LendDialog() {
  const { lendPreset, closeLend } = useLedger();
  return (
    <Dialog open={lendPreset !== null} title="Lend something" onClose={closeLend} width={520}>
      {lendPreset && <LendForm preset={lendPreset} onClose={closeLend} />}
    </Dialog>
  );
}

function LendForm({ preset, onClose }) {
  const { refresh } = useLedger();
  const toast = useToast();
  const [form, setForm] = useState(() => emptyForm(preset));
  const [options, setOptions] = useState({ items: [], people: [], loading: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Load what can be lent (items on the shelf) and who to lend to.
  useEffect(() => {
    Promise.all([itemsApi.list({ status: 'available' }), peopleApi.list()])
      .then(([{ items }, { people }]) => setOptions({ items, people, loading: false }))
      .catch((err) => {
        setFormError(err.message);
        setOptions((o) => ({ ...o, loading: false }));
      });
  }, []);

  const set = (field) => (event) => {
    setForm((f) => ({ ...f, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateLend(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const isNew = form.personId === NEW_PERSON;
    setBusy(true);
    setFormError('');
    try {
      const { loan } = await loansApi.create({
        itemId: form.itemId,
        ...(isNew ? { newPersonName: form.newPersonName.trim() } : { personId: form.personId }),
        lentAt: form.lentAt,
        dueAt: form.dueAt,
        note: form.note,
      });
      toast(`Lent ${loan.item.name} to ${loan.person.name}. Due ${formatDate(loan.dueAt)}.`, 'success');
      onClose();
      refresh();
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
      setBusy(false);
    }
  };

  const noItems = !options.loading && options.items.length === 0;

  if (noItems) {
    return (
      <>
        <p>Everything on your shelf is already lent out, or your shelf is empty. Add an item first.</p>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" to="/shelf?add=1" onClick={onClose}>
            Add an item
          </Button>
        </DialogActions>
      </>
    );
  }

  return (
        <form className={styles.form} onSubmit={submit} noValidate>
          <Field label="What are you lending?" error={errors.itemId}>
            {(props) => (
              <select {...props} value={form.itemId} onChange={set('itemId')} disabled={options.loading}>
                <option value="">{options.loading ? 'Loading your shelf…' : 'Choose an item'}</option>
                {options.items.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Who’s borrowing it?" error={errors.personId}>
            {(props) => (
              <select {...props} value={form.personId} onChange={set('personId')} disabled={options.loading}>
                <option value="">Choose a person</option>
                {options.people.map((person) => (
                  <option key={person._id} value={person._id}>
                    {person.name}
                  </option>
                ))}
                <option value={NEW_PERSON}>Someone new…</option>
              </select>
            )}
          </Field>

          {form.personId === NEW_PERSON && (
            <Field label="Their name" error={errors.newPersonName} hint="They’ll be added to your people.">
              {(props) => <input {...props} value={form.newPersonName} onChange={set('newPersonName')} maxLength={60} autoFocus />}
            </Field>
          )}

          <div className={styles.pair}>
            <Field label="Lent on" error={errors.lentAt}>
              {(props) => <input {...props} type="date" value={form.lentAt} max={todayISO()} onChange={set('lentAt')} />}
            </Field>
            <Field label="Due back" error={errors.dueAt}>
              {(props) => <input {...props} type="date" value={form.dueAt} min={form.lentAt} onChange={set('dueAt')} />}
            </Field>
          </div>
          <div className={styles.chips} role="group" aria-label="Quick due dates">
            {QUICK_PICKS.map((pick) => (
              <button
                key={pick.days}
                type="button"
                className={styles.chip}
                onClick={() => setForm((f) => ({ ...f, dueAt: addDaysISO(f.lentAt || todayISO(), pick.days) }))}
              >
                {pick.label}
              </button>
            ))}
          </div>

          <Field label="Note (optional)">
            {(props) => (
              <input {...props} value={form.note} onChange={set('note')} maxLength={300} placeholder="e.g. Needs it for a trip on the 20th" />
            )}
          </Field>

          <FormError>{formError}</FormError>
          <DialogActions>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" busy={busy}>
              Lend it
            </Button>
          </DialogActions>
        </form>
  );
}
