import { useState } from 'react';
import { Button } from './Button.jsx';
import { Dialog, DialogActions } from './Dialog.jsx';
import { FormError } from './Field.jsx';

/** Asks before a destructive action. `onConfirm` may throw; its message is shown inline. */
export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setError('');
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} title={title} description={description} onClose={close} width={420}>
      <FormError>{error}</FormError>
      <DialogActions>
        <Button onClick={close}>Cancel</Button>
        <Button variant="danger" onClick={confirm} busy={busy}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
