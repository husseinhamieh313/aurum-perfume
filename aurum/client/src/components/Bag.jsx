import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { money } from '../lib/product';
import Bottle from './Bottle';
import Icon from './Icon';

export default function Bag() {
  const { user, cart, removeFromCart, updateQty, cartTotal } = useAuth();
  const { bagOpen, setBagOpen } = useStore();
  const navigate = useNavigate();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (bagOpen && !d.open) d.showModal();
    if (!bagOpen && d.open) d.close();
  }, [bagOpen]);
  const leave = to => { setBagOpen(false); navigate(to); window.scrollTo(0, 0); };
  return (
    <dialog ref={ref} className="bag" aria-labelledby="bag-title" onClose={() => setBagOpen(false)} onClick={e => e.target === ref.current && setBagOpen(false)}>
      <div className="bag-in">
        <header>
          <h2 id="bag-title">Your bag</h2>
          <button type="button" className="icon-btn" aria-label="Close bag" onClick={() => setBagOpen(false)}><Icon name="close" /></button>
        </header>
        {cart.length === 0 ? (
          <div className="bag-empty">
            <p>Nothing in it yet.</p>
            <button type="button" className="btn" onClick={() => leave('/shop')}>Explore the collection</button>
          </div>
        ) : (<>
          <ul className="lines">{cart.map(item => <BagLine key={item.key} item={item} onQty={q => updateQty(item.key, q)} onRemove={() => removeFromCart(item.key)} />)}</ul>
          <footer>
            <p className="total"><span>Subtotal</span><strong>{money(cartTotal)}</strong></p>
            <button type="button" className="btn btn-gold btn-wide" onClick={() => leave('/checkout')}>{user ? 'Go to checkout' : 'Sign in to check out'}</button>
          </footer>
        </>)}
      </div>
    </dialog>
  );
}

export function BagLine({ item, onQty, onRemove }) {
  const { products } = useStore();
  const product = products.find(p => p.id === item.id) || item;
  return (
    <li className="line">
      <Bottle studio product={product} />
      <div>
        <p className="line-name">{item.name}</p>
        <p className="muted">{item.brand_name}, {(item.sizeLabel || '').toLowerCase()}{!onQty && ` × ${item.qty}`}</p>
        {onQty && (
          <div className="qty">
            <button type="button" aria-label={`One fewer ${item.name}`} onClick={() => onQty(item.qty - 1)}><Icon name="minus" size={16} /></button>
            <span aria-live="polite">{item.qty}</span>
            <button type="button" aria-label={`One more ${item.name}`} onClick={() => onQty(item.qty + 1)}><Icon name="plus" size={16} /></button>
            <button type="button" className="text-btn" onClick={onRemove}>Remove</button>
          </div>
        )}
      </div>
      <p className="line-price">{money(item.price * item.qty)}</p>
    </li>
  );
}
