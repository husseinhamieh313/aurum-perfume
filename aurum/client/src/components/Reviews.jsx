import React, { useCallback, useEffect, useId, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Field from './Field';
import { StarInput, Stars } from './Stars';

const when = d => new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/* Reviews of one perfume (productId) or of the shop itself. */
export default function Reviews({ productId, heading }) {
  const { user } = useAuth();
  const [data, setData] = useState({ reviews: [], avg: 0, count: 0 });
  const [state, setState] = useState('loading');
  const [writing, setWriting] = useState(false);
  const [thanks, setThanks] = useState(false);
  const url = productId ? `/reviews/product/${productId}` : '/site-reviews';
  const load = useCallback(() => api.get(url).then(r => { setData(r.data); setState('ready'); }).catch(() => setState('failed')), [url]);
  useEffect(() => { setWriting(false); setThanks(false); load(); }, [load]);

  return (
    <section className="reviews wrap" aria-label="Reviews">
      <div className="reviews-head">
        <h2>{heading}</h2>
        {data.count > 0 && <p className="reviews-avg"><strong>{data.avg.toFixed(1)}</strong><Stars rating={data.avg} /><span>from {data.count} {data.count === 1 ? 'review' : 'reviews'}</span></p>}
        {state === 'ready' && data.count === 0 && <p className="muted">No reviews yet. Yours would be the first.</p>}
        {state === 'failed' && <p className="muted">Reviews could not be loaded just now.</p>}
        {thanks ? <p className="note-ok" role="status">Thank you. Your review is published.</p>
          : !writing && <button type="button" className="btn" onClick={() => setWriting(true)}>Write a review</button>}
      </div>
      {writing && <ReviewForm productId={productId} user={user} onCancel={() => setWriting(false)} onDone={() => { setWriting(false); setThanks(true); load(); }} />}
      {data.reviews.length > 0 && (
        <ul className="review-list">{data.reviews.map(r => (
          <li key={r.id}>
            <Stars rating={r.rating} />
            {r.title && <h3>{r.title}</h3>}
            {r.body && <p>{r.body}</p>}
            <p className="muted">{r.name}, {when(r.created)}</p>
          </li>
        ))}</ul>
      )}
    </section>
  );
}

function ReviewForm({ productId, user, onDone, onCancel }) {
  const id = useId();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', rating: 0, title: '', body: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const submit = async e => {
    e.preventDefault();
    if (!form.rating) { setErr('Choose a star rating.'); return; }
    if (!form.name.trim()) { setErr('Add your name.'); return; }
    if (!form.body.trim()) { setErr('Write a few words for your review.'); return; }
    setSaving(true); setErr('');
    try {
      await api.post(productId ? '/reviews' : '/site-reviews', { ...form, user_id: user?.id || null, ...(productId && { product_id: productId }) });
      onDone();
    } catch (x) { setErr(x.response?.data?.error || 'Your review was not sent. Try again.'); setSaving(false); }
  };
  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <StarInput value={form.rating} onChange={set('rating')} name={`${id}-rating`} />
      <div className="two">
        <Field label="Name" value={form.name} onChange={set('name')} autoComplete="name" required />
        <Field label="Email (not shown)" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
      </div>
      <Field label="Title" value={form.title} onChange={set('title')} />
      <Field label="Review" multiline value={form.body} onChange={set('body')} required />
      {err && <p className="note-bad" role="alert">{err}</p>}
      <div className="row">
        <button type="submit" className="btn btn-gold" disabled={saving}>{saving ? 'Sending…' : 'Publish review'}</button>
        <button type="button" className="text-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
