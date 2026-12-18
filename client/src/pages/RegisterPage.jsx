import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { Field, FormError } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { validateRegistration } from '../utils/validation.js';
import { AuthLayout } from './AuthLayout.jsx';
import styles from './AuthPage.module.css';

export function RegisterPage() {
  useDocumentTitle('Create account');
  const { register, status } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'signed-in') return <Navigate to="/" replace />;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError('');
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your account">
      <form className={styles.form} onSubmit={submit} noValidate>
        <Field label="Your name" error={errors.name}>
          {(props) => <input {...props} autoComplete="name" value={form.name} onChange={set('name')} maxLength={60} />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(props) => <input {...props} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}
        </Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters.">
          {(props) => <input {...props} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
        </Field>
        <FormError>{formError}</FormError>
        <Button type="submit" variant="primary" className={styles.submit} busy={busy}>
          Create account
        </Button>
      </form>
      <p className={styles.switch}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
