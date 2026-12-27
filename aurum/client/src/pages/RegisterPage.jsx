import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const handle = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try { await register(form.name, form.email, form.password); navigate('/'); }
    catch (err) { setError(err.response?.data?.error || 'We could not create the account. Try again.'); setLoading(false); }
  };
  return (
    <AuthShell title="Create your account">
      <form onSubmit={handle}>
        <Field label="Full name" value={form.name} onChange={set('name')} autoComplete="name" required />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" minLength={6} hint="At least 6 characters" required />
        {error && <p className="note-bad" role="alert">{error}</p>}
        <button type="submit" className="btn btn-gold btn-wide" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted">Already have one? <Link to="/login">Sign in</Link></p>
    </AuthShell>
  );
}
