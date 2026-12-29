import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Bottle from '../components/Bottle';
import Icon from '../components/Icon';
import { studioOf } from '../lib/studio';
import { bestSellers, cash, count, day, isLow, isOpen, isOut, LOW, pieces, salesByMonth, sold, useAdmin } from './shop';
import { Empty, Status, Thumb } from './ui';

function Months({ months }) {
  const top = Math.max(...months.map(m => m.total), 1);
  const best = months.reduce((a, b) => (b.total > a.total ? b : a));
  return (
    <ul className="a-months" aria-label="Sales by month">
      {months.map((m, i) => (
        <li key={m.key} tabIndex={0} className={`${i === months.length - 1 ? 'is-now' : ''} ${m === best || i === months.length - 1 ? 'is-named' : ''}`} style={{ '--h': m.total / top, '--i': i }}>
          <span className="a-month-tip"><b>{cash(m.total)}</b><small>{count(m.orders, 'order')}</small></span>
          <span className="a-month-bar" aria-hidden="true" />
          <span className="a-month-name"><abbr title={m.long}>{m.short}</abbr></span>
        </li>
      ))}
    </ul>
  );
}

function Task({ to, n, label, done }) {
  return (
    <li className={n ? '' : 'is-clear'}>
      <Link to={to}><b>{n || <Icon name="check" size={30} />}</b><span>{n ? label : done}</span></Link>
    </li>
  );
}

export default function Overview() {
  const { products, orders, messages } = useAdmin();
  const { user } = useAuth();
  const months = salesByMonth(orders);
  const now = months.at(-1), last = months.at(-2);
  const earned = sold(orders);
  const best = bestSellers(orders, products);
  const pictured = p => studioOf(p) || p.images?.[0];
  /* The perfume that sells most lights the page. Until something sells, the newest one does. */
  const star = best.find(b => pictured(b.product));
  const lead = star?.product || products.find(p => studioOf(p) && !isOut(p)) || products.find(pictured);
  const tone = lead && studioOf(lead);
  const open = orders.filter(isOpen), unread = messages.filter(m => !m.is_read);
  const out = products.filter(isOut), low = products.filter(isLow).sort((a, b) => a.stock - b.stock);
  const restock = [...out, ...low];
  const hour = new Date().getHours();
  const hello = `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`;

  return (
    <>
      <section className={`a-stage ${earned.length ? '' : 'is-quiet'}`} style={tone ? { '--tone': tone.deep, '--tone-glow': tone.glow } : undefined}>
        <div className="a-stage-text">
          <h1>{hello}</h1>
          {earned.length ? (
            <>
              <p className="a-stage-figure">{cash(now.total)}</p>
              <p className="a-stage-note">Sales in {now.long}, from {count(now.orders, 'order')}. {last.total > 0 && `${last.long} closed at ${cash(last.total)}.`}</p>
              <Months months={months} />
            </>
          ) : (
            <>
              <p className="a-stage-open">Your shop is open.</p>
              <p className="a-stage-note">{count(products.length, 'perfume')} on the shelf. Your first order will appear here, and sales will build up month by month.</p>
            </>
          )}
        </div>
        {lead && (
          <Link className="a-stage-bottle" to={`/admin/products/${lead.id}`}>
            <Bottle product={lead} studio eager />
            <span className="a-stage-name"><b>{lead.name}</b><span>{star ? `Best seller, ${star.qty} sold` : count(lead.stock, 'bottle') + ' in stock'}</span></span>
          </Link>
        )}
      </section>

      <ul className="a-tasks" aria-label="Waiting for you">
        <Task to="/admin/orders?show=open" n={open.length} label={open.length === 1 ? 'order to send' : 'orders to send'} done="No orders waiting" />
        <Task to="/admin/messages" n={unread.length} label={unread.length === 1 ? 'new message' : 'new messages'} done="No new messages" />
        <Task to="/admin/products?show=out" n={out.length} label={out.length === 1 ? 'perfume sold out' : 'perfumes sold out'} done="Nothing sold out" />
        <Task to="/admin/products?show=low" n={low.length} label="running low" done="Nothing running low" />
      </ul>

      <div className="a-split">
        <section>
          <header className="a-sub"><h2>Latest orders</h2>{orders.length > 0 && <Link to="/admin/orders">All orders</Link>}</header>
          {orders.length === 0 ? <Empty title="No orders yet">When a customer checks out, the order lands here with their address.</Empty> : (
            <ul className="a-list">
              {orders.slice(0, 5).map(o => (
                <li key={o.id}>
                  <Link to={`/admin/orders?show=all&open=${o.id}`} className="a-order-line">
                    <span className="a-two-line"><b>{o.customer}</b><small>{day(o.created)}, {count(pieces(o), 'bottle')}</small></span>
                    <Status status={o.status} /><b className="num">{cash(o.total)}</b>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <header className="a-sub"><h2>To restock</h2>{restock.length > 0 && <Link to="/admin/products">All products</Link>}</header>
          {restock.length === 0 ? <Empty title="The shelf is full">Perfumes with {LOW} bottles or fewer show up here.</Empty> : (
            <ul className="a-list">
              {restock.slice(0, 5).map(p => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}`} className="a-stock-line">
                    <Thumb product={p} /><span className="a-two-line"><b>{p.name}</b><small>{p.brand_name}</small></span>
                    <span className={isOut(p) ? 'a-out' : 'a-low'}>{isOut(p) ? 'Sold out' : `${p.stock} left`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {best.length > 1 && (
        <section>
          <header className="a-sub"><h2>What sells</h2></header>
          <ol className="a-sellers">
            {best.slice(0, 5).map(({ product: p, qty }) => (
              <li key={p.id}><Link to={`/admin/products/${p.id}`}><Bottle product={p} studio /><span className="a-two-line"><b>{p.name}</b><small>{qty} sold</small></span></Link></li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
