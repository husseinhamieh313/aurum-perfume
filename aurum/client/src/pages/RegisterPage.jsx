import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation(); // where the visitor was headed, such as checkout
  const setup = useSearchParams()[0].get('setup') || undefined; // the owner's link for the first admin
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const handle = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try { await register(form.name, form.email, form.password, setup); navigate(setup ? '/admin' : state?.from || '/', { replace: Boolean(state?.from) }); }
    catch (err) { setError(err.response?.data?.error || 'We could not create the account. Try again.'); setLoading(false); }
  };
  return (
    <AuthShell title={setup ? 'Create the shop’s admin' : 'Create your account'}>
      {state?.from && <p className="auth-why">You need an account to check out. Your bag is saved.</p>}
      <form onSubmit={handle}>
        <Field label="Full name" value={form.name} onChange={set('name')} autoComplete="name" required />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" minLength={setup ? 12 : 6} hint={`At least ${setup ? 12 : 6} characters`} required />
        {error && <p className="note-bad" role="alert">{error}</p>}
        <button type="submit" className="btn btn-gold btn-wide" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted">Already have one? <Link to="/login" state={state} replace={Boolean(state?.from)}>Sign in</Link></p>
    </AuthShell>
  );
}
