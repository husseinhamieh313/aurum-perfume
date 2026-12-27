import React, { useDeferredValue, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { morph } from '../lib/motion';
import { CATEGORIES, sizesOf } from '../lib/product';

const SORTS = { new: 'Newest first', low: 'Price, low to high', high: 'Price, high to low', name: 'Name, A to Z' };
const entry = p => sizesOf(p)[0]?.price ?? 0;

export default function ShopPage() {
  const { products, brands, status, reload } = useStore();
  const [params, setParams] = useSearchParams();
  const cat = params.get('for') || '', house = params.get('house') || '', q = params.get('q') || '', sort = params.get('sort') || 'new';
  const search = useDeferredValue(q);

  const set = (key, value, animate = true) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    const run = () => setParams(next, { replace: true });
    if (animate) morph(run); else run();
  };
  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    const found = products.filter(p => (!cat || p.category === cat) && (!house || String(p.brand_id) === house)
      && (!s || [p.name, p.brand_name, p.notes, p.description].some(t => (t || '').toLowerCase().includes(s))));
    if (sort === 'low') found.sort((a, b) => entry(a) - entry(b));
    if (sort === 'high') found.sort((a, b) => entry(b) - entry(a));
    if (sort === 'name') found.sort((a, b) => a.name.localeCompare(b.name));
    return found;
  }, [products, cat, house, search, sort]);
  const cats = CATEGORIES.filter(([k]) => products.some(p => p.category === k));
  const filtered = cat || house || q;

  return (
    <div className="page wrap shop">
      <h1>{house ? brands.find(b => String(b.id) === house)?.name || 'The collection' : 'The collection'}</h1>
      <div className="filters">
        <input type="search" aria-label="Search by name, house or note" placeholder="Search a name, house or note" value={q} onChange={e => set('q', e.target.value, false)} />
        <fieldset className="chips">
          <legend className="sr-only">For</legend>
          {[['', 'All'], ...cats].map(([k, label]) => <label key={k}><input type="radio" name="for" checked={cat === k} onChange={() => set('for', k)} /><span>{label}</span></label>)}
        </fieldset>
        <select aria-label="House" value={house} onChange={e => set('house', e.target.value)}>
          <option value="">Every house</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select aria-label="Sort" value={sort} onChange={e => set('sort', e.target.value)}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <p className="muted" role="status">{status === 'ready' && `${list.length} ${list.length === 1 ? 'perfume' : 'perfumes'}`}</p>
      </div>
      {status === 'loading' && <div className="grid" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card-ghost" />)}</div>}
      {status === 'failed' && <div className="state"><p>The collection could not be loaded. The shop’s server may be off.</p><button type="button" className="btn" onClick={reload}>Try again</button></div>}
      {status === 'ready' && list.length === 0 && <div className="state"><p>Nothing matches that yet.</p>{filtered && <button type="button" className="btn" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}</div>}
      <div className="grid">{list.map(p => <ProductCard key={p.id} product={p} tint morphs />)}</div>
    </div>
  );
}
