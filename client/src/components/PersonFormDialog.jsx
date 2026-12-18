import { useState } from 'react';
import { peopleApi } from '../api/index.js';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { Field, FormError } from './Field.jsx';
import styles from './Forms.module.css';

/** Adds a person, or edits one when `person` is passed. */
export function PersonFormDialog({ open, person, onClose }) {
  return (
    <Dialog open={open} title={person ? 'Edit person' : 'Add a person'} onClose={onClose}>
      <PersonForm person={person} onClose={onClose} />
    </Dialog>
  );
}

function PersonForm({ person, onClose }) {
  const { refresh } = useLedger();
  const toast = useToast();
  const [form, setForm] = useState({ name: person?.name ?? '', contact: person?.contact ?? '', notes: person?.notes ?? '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Enter their name.' });

    setBusy(true);
    setFormError('');
    try {
      const { person: saved } = person ? await peopleApi.update(person._id, form) : await peopleApi.create(form);
      toast(person ? `Saved ${saved.name}` : `Added ${saved.name}`, 'success');
      onClose();
      refresh();
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.status === 409 ? 'You already have someone with this name.' : err.message);
      setBusy(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name}>
        {(props) => <input {...props} value={form.name} onChange={set('name')} maxLength={60} autoFocus />}
      </Field>
      <Field label="Phone or email (optional)" error={errors.contact} hint="So you know how to ask for it back.">
        {(props) => <input {...props} value={form.contact} onChange={set('contact')} maxLength={120} />}
      </Field>
      <Field label="Notes (optional)" error={errors.notes}>
        {(props) => <textarea {...props} value={form.notes} onChange={set('notes')} maxLength={500} />}
      </Field>
      <FormError>{formError}</FormError>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" busy={busy}>
          {person ? 'Save changes' : 'Add person'}
        </Button>
      </DialogActions>
    </form>
  );
}
