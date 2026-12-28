import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { BagLine } from '../components/Bag';
import Field from '../components/Field';
import { money } from '../lib/product';

const STEPS = [
  ['Confirmed', 'We have your order.'],
  ['Processing', 'We’re preparing your fragrances with care.'],
  ['Shipped', 'It’s on its way to you.'],
  ['Delivered', 'It has arrived. Enjoy.'],
];

export default function TrackOrderPage() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get('id') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const track = async raw => {
    const id = raw.trim().toUpperCase();
    if (!id) { setErr('Enter your order number.'); return; }
    setLoading(true); setErr(''); setOrder(null);
    try { setOrder((await api.get(`/orders/track/${encodeURIComponent(id)}`)).data); }
    catch (e) { setErr(e.response?.data?.error || 'We could not look that up just now. Try again.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (params.get('id')) track(params.get('id')); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const at = order ? STEPS.findIndex(([s]) => s === order.status) : -1;
  const items = order ? (Array.isArray(order.items) ? order.items : JSON.parse(order.items || '[]')) : [];
  return (
    <div className="page wrap track">
      <h1>Where is my order?</h1>
      <form className="track-form" onSubmit={e => { e.preventDefault(); track(orderId); }}>
        <Field label="Order number" placeholder="AUR-12345678" value={orderId} onChange={v => setOrderId(v.toUpperCase())} autoComplete="off" />
        <button type="submit" className="btn btn-gold" disabled={loading}>{loading ? 'Looking…' : 'Track order'}</button>
      </form>
      {err && <p className="note-bad" role="alert">{err}</p>}
      {order && (
        <div className="track-result" key={order.id}>
          {order.status === 'Cancelled'
            ? <p className="note-bad">This order was cancelled. Contact us if you have questions.</p>
            : <ol className="steps" style={{ '--done': Math.max(0, at) / (STEPS.length - 1) }}>{STEPS.map(([s, text], i) => (
              <li key={s} className={i <= at ? 'is-done' : ''} aria-current={i === at ? 'step' : undefined} style={{ '--i': i }}><b>{s}</b>{i === at && <span>{text}</span>}</li>
            ))}</ol>}
          <div>
            <h2>{order.id}</h2>
            <p className="muted">Placed {new Date(order.created).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}. {order.address}</p>
            <ul className="lines">{items.map((i, n) => <BagLine key={n} item={i} />)}</ul>
            <p className="total total-all"><span>Total</span><strong>{money(order.total)}</strong></p>
          </div>
        </div>
      )}
    </div>
  );
}
