import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAtCentre, useGo } from '../lib/motion';
import { money, sizesOf } from '../lib/product';
import { wearRoom } from '../lib/room';
import Bottle from './Bottle';

/* A tall section whose row of bottles slides sideways as the page scrolls.
   The slide is CSS (scroll-driven); elsewhere it is an ordinary sideways scroller. */
export default function Shelf() {
  const { products, roomOf } = useStore();
  const list = products.filter(p => p.stock > 0 && p.images[0]).slice(0, 7);
  const go = useGo();
  const ref = useAtCentre(() => list[0] && wearRoom(roomOf(list[0].id)));
  const track = useRef(null);
  if (list.length < 3) return null;

  // Keyboard focus moves the page to where that bottle is in view.
  const reveal = n => {
    const el = track.current.closest('.shelf');
    if (getComputedStyle(track.current).animationName === 'none') return;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (room * n) / list.length, behavior: 'instant' });
  };
  return (
    <section ref={ref} className="shelf" style={{ '--n': list.length }} aria-labelledby="shelf-title">
      <div className="shelf-pin">
        <div className="shelf-track" ref={track}>
          <div className="shelf-head">
            <h2 id="shelf-title">New on the shelf</h2>
            <Link to="/shop" className="btn">See all {products.length} perfumes</Link>
          </div>
          {list.map((p, n) => (
            <a key={p.id} className="shelf-item" href={`/perfume/${p.id}`} onFocus={e => e.currentTarget.matches(':focus-visible') && reveal(n + 1)}
              onPointerEnter={e => e.pointerType === 'mouse' && wearRoom(roomOf(p.id))}
              onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/perfume/${p.id}`, e.currentTarget.querySelector('.bottle')); }}>
              <Bottle studio product={p} />
              <h3>{p.name}</h3>
              <p>{p.brand_name}{sizesOf(p)[0] && `, from ${money(sizesOf(p)[0].price)}`}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
