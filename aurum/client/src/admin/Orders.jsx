import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import Field from '../components/Field';
import Icon from '../components/Icon';
import { cash, count, day, isOpen, itemsOf, NEXT, PAYMENT, pieces, sold, STATUSES, useAdmin } from './shop';
import { Choice, Empty, PageHead, Search, Status, Thumb } from './ui';

const SHOW = [
  ['open', 'To send', isOpen], ['Shipped', 'On the way', o => o.status === 'Shipped'], ['Delivered', 'Delivered', o => o.status === 'Delivered'],
  ['Cancelled', 'Cancelled', o => o.status === 'Cancelled'], ['all', 'All', () => true],
];

function Order({ order: o, startOpen }) {
  const { products, act } = useAdmin();
  const [open, setOpen] = useState(startOpen);
  const [busy, setBusy] = useState(false);
  const items = itemsOf(o);
  const next = NEXT[o.status];
  const at = STATUSES.indexOf(o.status);
  const move = async status => {
    setBusy(true);
    await act(() => api.put(`/orders/${o.id}/status`, { status }), `${o.customer}'s order is now ${status.toLowerCase()}`);
    setBusy(false);
  };
  return (
    <li className={`a-order ${open ? 'is-open' : ''}`}>
      <button type="button" className="a-order-head" aria-expanded={open} onClick={() => setOpen(x => !x)}>
        <span className="a-two-line"><b>{o.customer}</b><small>{o.id}</small></span>
        <span className="a-order-when">{day(o.created)}</span>
        <span className="a-order-count">{count(pieces(o), 'bottle')}</span>
        <Status status={o.status} />
        <b className="num">{cash(o.total)}</b>
        <Icon name="chevron" size={20} />
      </button>
      {open && (
        <div className="a-order-body">
          <ol className="a-steps" aria-label="Progress">
            {STATUSES.slice(0, 4).map((s, i) => <li key={s} className={o.status !== 'Cancelled' && i <= at ? 'is-done' : ''} aria-current={i === at ? 'step' : undefined}>{s}</li>)}
          </ol>
          <ul className="a-items">
            {items.map((i, n) => (
              <li key={i.key || n}>
                <Thumb product={products.find(p => p.id === i.id) || { name: i.name }} />
                <span className="a-two-line"><b>{i.name}</b><small>{[i.brand_name, i.sizeLabel].filter(Boolean).join(', ')}</small></span>
                <span>{i.qty} × {cash(i.price)}</span>
              </li>
            ))}
          </ul>
          <dl className="a-facts">
            <div><dt>Deliver to</dt><dd>{o.address || 'No address given'}</dd></div>
            <div><dt>Email</dt><dd>{o.email ? <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your AURUM order ${o.id}`)}`}>{o.email}</a> : 'None given'}</dd></div>
            <div><dt>Payment</dt><dd>{PAYMENT[o.payment] || o.payment}</dd></div>
          </dl>
          <div className="a-order-actions">
            {next && <button type="button" className="btn btn-gold" disabled={busy} onClick={() => move(next[0])}>{next[1]}</button>}
            <Field label="Status" options={STATUSES} value={o.status} disabled={busy} onChange={move} />
            {o.status === 'Cancelled' && <p className="muted">The bottles are not put back in stock by themselves. Add them again in Products.</p>}
          </div>
        </div>
      )}
    </li>
  );
}

export default function Orders() {
  const { orders } = useAdmin();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const waiting = orders.filter(isOpen).length;
  const show = SHOW.some(([k]) => k === params.get('show')) ? params.get('show') : waiting ? 'open' : 'all';
  const q = search.trim().toLowerCase();
  const pass = SHOW.find(([k]) => k === show)[2];
  /* A search looks through every order, whichever group is showing. */
  const list = orders.filter(o => (q ? [o.id, o.customer, o.email, o.address].some(x => x?.toLowerCase().includes(q)) : pass(o)));
  const total = sold(orders).reduce((s, o) => s + Number(o.total || 0), 0);
  return (
    <>
      <PageHead title="Orders" note={orders.length ? `${count(orders.length, 'order')}, ${cash(total)} in sales` : undefined} />
      {orders.length === 0 ? <Empty title="No orders yet">When a customer checks out, the order lands here with their address and what they bought.</Empty> : (
        <>
          <div className="a-tools">
            <Search label="Search by name, order number or address" value={search} onChange={setSearch} />
            <Choice name="show" legend="Which orders" value={q ? '' : show} onChange={v => { setSearch(''); setParams({ show: v }, { replace: true }); }} options={SHOW.map(([k, label, test]) => [k, label, orders.filter(test).length])} />
          </div>
          {list.length ? <ul className="a-list">{list.map(o => <Order key={o.id} order={o} startOpen={params.get('open') === o.id} />)}</ul>
            : <Empty title={q ? `Nothing matches "${search.trim()}"` : 'Nothing here'} />}
        </>
      )}
    </>
  );
}
