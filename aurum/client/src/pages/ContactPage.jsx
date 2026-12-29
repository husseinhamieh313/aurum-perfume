import React, { useState } from 'react';
import api from '../api';
import Field from '../components/Field';
import { notifyOwner } from '../lib/notify';
import { EMAIL, PHONE, phoneLink } from '../lib/shop';

const BLANK = { name: '', email: '', subject: '', message: '' };

export default function ContactPage() {
  const [form, setForm] = useState(BLANK);
  const [state, setState] = useState('');
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const send = async e => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) { setState('Add your name, email and message first.'); return; }
    setState('sending');
    try { await api.post('/messages', form); notifyOwner(form); setForm(BLANK); setState('sent'); }
    catch { setState(`Your message was not sent. Try again, or write to ${EMAIL}.`); }
  };
  return (
    <div className="page wrap split">
      <div>
        <h1>Ask us anything</h1>
        <p className="lead">We reply within 24 hours.</p>
        <address>
          {PHONE && <a href={phoneLink}>{PHONE}</a>}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <span>Sidon, Lebanon</span>
          <span>Monday to Saturday, 10am to 8pm</span>
        </address>
      </div>
      <form onSubmit={send} noValidate>
        <div className="two">
          <Field label="Your name" value={form.name} onChange={set('name')} autoComplete="name" required />
          <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </div>
        <Field label="Subject (optional)" value={form.subject} onChange={set('subject')} />
        <Field label="Message" multiline value={form.message} onChange={set('message')} required />
        {state === 'sent' ? <p className="note-ok" role="status">Message sent. We’ll reply within 24 hours.</p> : state && state !== 'sending' && <p className="note-bad" role="alert">{state}</p>}
        <button type="submit" className="btn btn-gold" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
      </form>
    </div>
  );
}
