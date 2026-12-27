import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAtCentre } from '../lib/motion';
import { wearRoom } from '../lib/room';
import Bottle from './Bottle';

/* House names set as the picture. Pointing at one brings up its bottle. */
export default function Houses({ full = false }) {
  const { brands, products, roomOf } = useStore();
  const faceOf = b => products.find(p => p.brand_id === b.id && p.images[0]);
  const list = brands.filter(b => full || b.productCount > 0).sort((a, b) => b.productCount - a.productCount);
  const [on, setOn] = useState(null);
  const active = on ?? list.find(faceOf)?.id;
  const show = b => { setOn(b.id); const f = faceOf(b); if (f) wearRoom(roomOf(f.id)); };
  const ref = useAtCentre(() => { const b = list.find(x => x.id === active); if (b) show(b); });
  const Head = full ? 'h1' : 'h2';
  return (
    <section ref={ref} className={`houses wrap ${full ? 'is-full' : ''}`} aria-labelledby="houses-title">
      <Head id="houses-title">{brands.length > 0 ? 'The houses we carry' : 'Houses'}</Head>
      <ul>
        {list.map(b => (
          <li key={b.id} className={active === b.id ? 'is-on' : ''}>
            <Link to={`/shop?house=${b.id}`} onPointerEnter={e => e.pointerType === 'mouse' && show(b)} onFocus={() => show(b)}>
              <span className="house-name">{b.name}</span>
              <span className="house-meta">{[b.country, b.founded && `since ${b.founded}`].filter(Boolean).join(', ')}</span>
              <span className="house-count">{b.productCount} {b.productCount === 1 ? 'perfume' : 'perfumes'}</span>
            </Link>
            {full && b.description && <p>{b.description}</p>}
          </li>
        ))}
      </ul>
      <div className="houses-face" aria-hidden="true">
        {list.map(b => { const f = faceOf(b); return f && <Bottle studio key={b.id} product={f} className={active === b.id ? 'is-on' : ''} />; })}
      </div>
    </section>
  );
}
