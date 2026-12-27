import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { BagLine } from '../components/Bag';
import Field from '../components/Field';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { money } from '../lib/product';

const COUNTRIES = ['Lebanon', 'UAE', 'Saudi Arabia', 'Jordan', 'Egypt', 'Kuwait', 'Qatar', 'Bahrain', 'Oman', 'Other'];
const METHODS = [
  { key: 'cod', label: 'Cash on delivery', sub: 'Pay when your order arrives', enabled: true },
  { key: 'card', label: 'Credit or debit card', sub: 'Coming soon', enabled: false },
  { key: 'wish', label: 'Wish Pay', sub: 'Coming soon', enabled: false },
];
const FREE_FROM = 100, SHIPPING = 15;

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart, user } = useAuth();
  const [form, setForm] = useState({
    fname: user?.name?.split(' ')[0] || '', lname: user?.name?.split(' ').slice(1).join(' ') || '', email: user?.email || '',
    address: '', city: '', zip: '', country: 'Lebanon', payment: 'cod',
  });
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
        customer: `${form.fname} ${form.lname}`, email: form.email, items: cart, total, payment: form.payment,
        address: `${form.address}, ${form.city}, ${form.zip}, ${form.country}`,
      });
      clearCart(); setOrderId(data.id); window.scrollTo(0, 0);
    } catch (x) { setErr(x.response?.data?.error || 'The order did not go through. Try again.'); }
    finally { setLoading(false); }
  };

  if (orderId) return (
    <div className="page wrap done">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" pathLength="1" /><path d="M38 62l15 15 30-33" pathLength="1" /></svg>
      <h1>Thank you, {form.fname}</h1>
      <p className="lead">Your order number is <strong>{orderId}</strong>. We’ll write to {form.email} shortly.</p>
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
          {METHODS.map(m => (
            <label key={m.key}>
              <input type="radio" name="payment" checked={form.payment === m.key} disabled={!m.enabled} onChange={() => set('payment')(m.key)} />
              <span><b>{m.label}</b><small>{m.sub}</small></span><Icon name="check" />
            </label>
          ))}
        </fieldset>
      </div>
      <aside>
        <h2>Your order</h2>
        <ul className="lines">{cart.map(i => <BagLine key={i.key} item={i} />)}</ul>
        <p className="total"><span>Subtotal</span><span>{money(cartTotal)}</span></p>
        <p className="total"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></p>
        {shipping > 0 && <p className="muted">Orders over {money(FREE_FROM)} ship free.</p>}
        <p className="total total-all"><span>Total</span><strong>{money(total)}</strong></p>
        {err && <p className="note-bad" role="alert">{err}</p>}
        <button type="submit" className="btn btn-gold btn-wide" disabled={loading}>{loading ? 'Placing order…' : `Place order, ${money(total)}`}</button>
      </aside>
    </form>
  );
}
