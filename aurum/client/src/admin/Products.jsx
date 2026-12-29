import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import { CATEGORIES, hasProfile, sizesOf } from '../lib/product';
import { cash, count, isLow, isOut, useAdmin } from './shop';
import { Choice, Confirm, Empty, PageHead, Search, Thumb } from './ui';

export default function Products() {
  const { products, brands, act } = useAdmin();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [leaving, setLeaving] = useState(null);
  const TESTS = { all: () => true, out: isOut, low: isLow, ...Object.fromEntries(CATEGORIES.map(([k]) => [k, p => p.category === k])) };
  const show = TESTS[params.get('show')] ? params.get('show') : 'all';
  const q = search.trim().toLowerCase();
  const list = products.filter(p => TESTS[show](p) && (!brand || p.brand_id === Number(brand)) && (!q || `${p.name} ${p.brand_name || ''}`.toLowerCase().includes(q)));
  const n = k => products.filter(TESTS[k]).length;
  return (
    <>
      {leaving && <Confirm title={`Delete ${leaving.name}?`} action={`Delete ${leaving.name}`} onClose={() => setLeaving(null)} onConfirm={() => act(() => api.delete(`/products/${leaving.id}`), `${leaving.name} is deleted`)}>It disappears from the shop straight away, with its photos. This cannot be undone.</Confirm>}
      <PageHead title="Products" note={`${count(products.length, 'perfume')} in the shop`}><Link className="btn btn-gold" to="/admin/products/new">Add a perfume</Link></PageHead>
      <div className="a-tools">
        <Search label="Search perfumes" value={search} onChange={setSearch} />
        <select aria-label="Brand" value={brand} onChange={e => setBrand(e.target.value)}><option value="">All brands</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <Choice name="show" legend="Which perfumes" value={show} onChange={v => setParams({ show: v }, { replace: true })}
          options={[['all', 'All', n('all')], ...CATEGORIES.map(([k, l]) => [k, l, n(k)]), ['low', 'Running low', n('low')], ['out', 'Sold out', n('out')]]} />
      </div>
      {list.length === 0 ? <Empty title="No perfume matches">Try another word, brand or group.</Empty> : (
        <ul className="a-list a-products">
          {list.map(p => (
            <li key={p.id}>
              <Link to={`/admin/products/${p.id}`} className="a-product">
                <Thumb product={p} />
                <span className="a-two-line"><b>{p.name}</b><small>{p.brand_name || 'No brand'}{!hasProfile(p) && ', scent profile not set'}</small></span>
                <span className="a-prices">{sizesOf(p).map(s => <span key={s.key}><small>{s.label}</small>{cash(s.price)}</span>)}</span>
                <span className={`a-stock ${isOut(p) ? 'a-out' : isLow(p) ? 'a-low' : ''}`}>{isOut(p) ? 'Sold out' : `${p.stock} in stock`}</span>
              </Link>
              <button type="button" className="icon-btn a-bin" aria-label={`Delete ${p.name}`} onClick={() => setLeaving(p)}><Icon name="bin" size={20} /></button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
