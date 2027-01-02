import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../api';
import { BagLine } from '../components/Bag';
import Field from '../components/Field';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { money } from '../lib/product';

const COUNTRIES = ['Lebanon', 'UAE', 'Saudi Arabia', 'Jordan', 'Egypt', 'Kuwait', 'Qatar', 'Bahrain', 'Oman', 'Other'];
/* Card and Wish have no payment provider connected, so they can be announced but never chosen.
   The admin's Payments switches decide what is listed. */
const METHODS = [
  { key: 'cod', label: 'Cash on delivery', sub: 'Pay when your order arrives', works: true },
  { key: 'card', label: 'Credit or debit card' },
  { key: 'wish', label: 'Wish Pay' },
];
function methodsFrom(settings) {
  return METHODS.filter(m => settings[`payment_${m.key}_enabled`] !== '0')
    .map(m => ({ ...m, ready: Boolean(m.works) && settings[`payment_${m.key}_soon`] !== '1' }));
}
const FREE_FROM = 100, SHIPPING = 15;

/* What was typed when a sign-in ran out mid-checkout, kept for the same person until they are back. */
let held = null;

/* Orders belong to an account, so a visitor with something in the bag signs in first and then comes back here. */
export default function CheckoutPage() {
  const { cart, user } = useAuth();
  if (!user && cart.length > 0) return <Navigate to="/login" replace state={{ from: '/checkout', expired: Boolean(held) }} />;
  return <Checkout />;
}

function Checkout() {
  const { cart, cartTotal, clearCart, user, logout } = useAuth();
  const { reload } = useStore();
  const [settings, setSettings] = useState({});
  useEffect(() => { api.get('/settings').then(r => setSettings(r.data)).catch(() => {}); }, []);
  const methods = methodsFrom(settings);
  const canPay = methods.some(m => m.ready);
  const [form, setForm] = useState(() => (held && held.user === user?.email ? held.form : {
    fname: user?.name?.split(' ')[0] || '', lname: user?.name?.split(' ').slice(1).join(' ') || '', email: user?.email || '',
    address: '', city: '', zip: '', country: 'Lebanon', payment: 'cod',
  }));
  useEffect(() => { held = null; }, []);
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [err, setErr] = useState('');
  const set = k => v => setForm(f => ({ ...f, [k]: v }));

  const shipping = cartTotal > FREE_FROM ? 0 : SHIPPING;
  const total = cartTotal + shipping;

  const placeOrder = async e => {
    e.preventDefault();
    if (['fname', 'lname', 'email', 'address', 'city', 'zip'].some(k => !form[k].trim())) { setErr('Fill in every delivery field first.'); return; }
    setLoading(true); setErr('');
    try {
      const { data } = await api.post('/orders', {
        customer: `${form.fname} ${form.lname}`, email: form.email, items: cart.map(({ id, name, sizeKey, sizeLabel, price, qty }) => ({ id, name, sizeKey, sizeLabel, price, qty })), total, payment: form.payment,
        address: `${form.address}, ${form.city}, ${form.zip}, ${form.country}`,
      });
      clearCart(); setOrderId(data.id); window.scrollTo(0, 0);
    } catch (x) {
      if (x.response?.status === 401) { held = { user: user.email, form }; logout(); return; }
      if (x.response?.data?.code === 'PRICE_CHANGED') await reload(); setErr(x.response?.data?.error || 'The order did not go through. Try again.');
    }
    finally { setLoading(false); }
  };

  if (orderId) return (
    <div className="page wrap done">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" pathLength="1" /><path d="M38 62l15 15 30-33" pathLength="1" /></svg>
      <h1>Thank you, {form.fname}</h1>
      <p className="lead">Your order number is <strong>{orderId}</strong>. Keep it: you can follow your order with it on the Track order page.</p>
      <div className="row"><Link to={`/track?id=${orderId}`} className="btn btn-gold">Track this order</Link><Link to="/shop" className="btn">Keep shopping</Link></div>
    </div>
  );
  if (cart.length === 0) return <div className="page wrap"><h1>Checkout</h1><div className="state"><p>Your bag is empty.</p><Link to="/shop" className="btn">Explore the collection</Link></div></div>;

  return (
    <form className="page wrap checkout" onSubmit={placeOrder} noValidate>
      <h1>Checkout</h1>
      <div>
        <section>
          <h2>Where should it go?</h2>
          <div className="two">
            <Field label="First name" value={form.fname} onChange={set('fname')} autoComplete="given-name" required />
            <Field label="Last name" value={form.lname} onChange={set('lname')} autoComplete="family-name" required />
          </div>
          <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          <Field label="Street address" value={form.address} onChange={set('address')} autoComplete="street-address" required />
          <div className="two">
            <Field label="City" value={form.city} onChange={set('city')} autoComplete="address-level2" required />
            <Field label="Postal code" value={form.zip} onChange={set('zip')} autoComplete="postal-code" required />
          </div>
          <Field label="Country" options={COUNTRIES} value={form.country} onChange={set('country')} />
        </section>
        <fieldset className="methods">
          <legend>How will you pay?</legend>
          {methods.map(m => (
            <label key={m.key}>
              <input type="radio" name="payment" checked={m.ready && form.payment === m.key} disabled={!m.ready} onChange={() => set('payment')(m.key)} />
              <span><b>{m.label}</b><small>{m.ready ? m.sub : 'Coming soon'}</small></span><Icon name="check" />
            </label>
          ))}
          {!canPay && <p className="note-bad">We are not taking orders online at the moment. Please contact us.</p>}
        </fieldset>
      </div>
      <aside>
        <h2>Your order</h2>
        <ul className="lines">{cart.map(i => <BagLine key={i.key} item={i} />)}</ul>
        <p className="total"><span>Subtotal</span><span>{money(cartTotal)}</span></p>
        <p className="total"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></p>
        {shipping > 0 && <p className="muted">Orders over {money(FREE_FROM)} ship free.</p>}
        <p className="total total-all"><span>Total</span><strong>{money(total)}</strong></p>
        <p className="muted">This is a portfolio project. Nothing will be delivered or charged.</p>
        {err && <p className="note-bad" role="alert">{err}</p>}
        <button type="submit" className="btn btn-gold btn-wide" disabled={loading || !canPay}>{loading ? 'Placing order…' : `Place order, ${money(total)}`}</button>
      </aside>
    </form>
  );
}
