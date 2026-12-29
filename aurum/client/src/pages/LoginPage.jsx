import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation(); // where the visitor was headed, such as checkout
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const handle = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (state?.from) navigate(state.from, { replace: true });
      else navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) { setError(err.response?.data?.error || 'We could not sign you in. Try again.'); setLoading(false); }
  };
  return (
    <AuthShell title="Welcome back">
      {state?.from && <p className="auth-why">{state.expired ? 'Your sign-in ran out. Sign in again to place your order.' : 'Sign in or create an account to check out.'} Your bag is saved.</p>}
      <form onSubmit={handle}>
        <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required />
        {error && <p className="note-bad" role="alert">{error}</p>}
        <button type="submit" className="btn btn-gold btn-wide" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted">New here? <Link to="/register" state={state} replace={Boolean(state?.from)}>Create an account</Link></p>
    </AuthShell>
  );
}
