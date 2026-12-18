import { useState } from 'react';
import { itemsApi } from '../api/index.js';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES } from '../utils/categories.js';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { Field, FormError } from './Field.jsx';
import styles from './Forms.module.css';

/** Adds a new item, or edits one when `item` is passed. */
export function ItemFormDialog({ open, item, onClose }) {
  return (
    <Dialog open={open} title={item ? 'Edit item' : 'Add to your shelf'} onClose={onClose}>
      {/* Dialog only renders children while open, so the form starts fresh every time. */}
      <ItemForm item={item} onClose={onClose} />
    </Dialog>
  );
}

function ItemForm({ item, onClose }) {
  const { refresh } = useLedger();
  const toast = useToast();
  const [form, setForm] = useState({ name: item?.name ?? '', category: item?.category ?? 'book', notes: item?.notes ?? '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Give it a name.' });

    setBusy(true);
    setFormError('');
    try {
      const { item: saved } = item ? await itemsApi.update(item._id, form) : await itemsApi.create(form);
      toast(item ? `Saved ${saved.name}` : `Added ${saved.name} to your shelf`, 'success');
      onClose();
      refresh();
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.status === 409 ? 'You already have an item with this name.' : err.message);
      setBusy(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name}>
        {(props) => <input {...props} value={form.name} onChange={set('name')} maxLength={80} placeholder="e.g. Cordless drill" autoFocus />}
      </Field>
      <Field label="Category" error={errors.category}>
        {(props) => (
          <select {...props} value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Notes (optional)" error={errors.notes} hint="Anything a borrower should know.">
        {(props) => <textarea {...props} value={form.notes} onChange={set('notes')} maxLength={500} />}
      </Field>
      <FormError>{formError}</FormError>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" busy={busy}>
          {item ? 'Save changes' : 'Add item'}
        </Button>
      </DialogActions>
    </form>
  );
}
