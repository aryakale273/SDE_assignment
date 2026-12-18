import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button.jsx';
import { Field, FormError } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { DEMO_ACCOUNT } from '../utils/validation.js';
import { AuthLayout } from './AuthLayout.jsx';
import styles from './AuthPage.module.css';

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { signIn, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'signed-in') return <Navigate to="/" replace />;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (!form.email.trim()) found.email = 'Enter your email.';
    if (!form.password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError('');
    try {
      await signIn(form);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Sign in">
      <form className={styles.form} onSubmit={submit} noValidate>
        <Field label="Email" error={errors.email}>
          {(props) => <input {...props} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(props) => <input {...props} type="password" autoComplete="current-password" value={form.password} onChange={set('password')} />}
        </Field>
        <FormError>{formError}</FormError>
        <Button type="submit" variant="primary" className={styles.submit} busy={busy}>
          Sign in
        </Button>
      </form>
      <p className={styles.demo}>
        Running the demo data?{' '}
        <button type="button" onClick={() => setForm(DEMO_ACCOUNT)}>
          Fill in the demo account
        </button>
      </p>
      <p className={styles.switch}>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
