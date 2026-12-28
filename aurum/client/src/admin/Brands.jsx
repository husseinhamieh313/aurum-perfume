import React, { useState } from 'react';
import api from '../api';
import Field from '../components/Field';
import { studioOf } from '../lib/studio';
import { count, useAdmin } from './shop';
import { Confirm, Dialog, Empty, PageHead, Thumb } from './ui';

const FIELDS = [['name', 'Name'], ['country', 'Country'], ['founded', 'Founded, year'], ['website', 'Website'], ['logo', "Logo's web address"]];

function BrandForm({ brand, onClose }) {
  const { act } = useAdmin();
  const [form, setForm] = useState(Object.fromEntries([...FIELDS.map(([k]) => k), 'description'].map(k => [k, brand.id ? brand[k] || '' : ''])));
  const [saving, setSaving] = useState(false);
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const save = async e => {
    e.preventDefault(); setSaving(true);
    const ok = await act(() => (brand.id ? api.put(`/brands/${brand.id}`, form) : api.post('/brands', form)), `${form.name} is saved`);
    if (ok) onClose(); else setSaving(false);
  };
  return (
    <Dialog wide title={brand.id ? brand.name : 'Add a brand'} onClose={onClose}>
      <form onSubmit={save}>
        <div className="two">{FIELDS.map(([k, l]) => <Field key={k} label={l} value={form[k]} onChange={set(k)} required={k === 'name'} />)}</div>
        <Field label="Description" multiline value={form.description} onChange={set('description')} />
        <div className="row a-dialog-actions"><button className="btn btn-gold" disabled={saving}>{saving ? 'Saving' : 'Save brand'}</button><button type="button" className="text-btn" onClick={onClose}>Cancel</button></div>
      </form>
    </Dialog>
  );
}

export default function Brands() {
  const { brands, products, act } = useAdmin();
  const [editing, setEditing] = useState(null);
  const [leaving, setLeaving] = useState(null);
  return (
    <>
      {editing && <BrandForm brand={editing} onClose={() => setEditing(null)} />}
      {leaving && <Confirm title={`Delete ${leaving.name}?`} action={`Delete ${leaving.name}`} onClose={() => setLeaving(null)} onConfirm={() => act(() => api.delete(`/brands/${leaving.id}`), `${leaving.name} is deleted`)}>Its perfumes stay in the shop, without a brand.</Confirm>}
      <PageHead title="Brands" note={count(brands.length, 'house')}><button type="button" className="btn btn-gold" onClick={() => setEditing({})}>Add a brand</button></PageHead>
      {brands.length === 0 ? <Empty title="No brands yet">Add one before you add its perfumes.</Empty> : (
        <ul className="a-list a-brands">
          {brands.map(b => {
            const own = products.filter(p => p.brand_id === b.id);
            const pictured = own.filter(p => studioOf(p) || p.images?.[0]);
            return (
              <li key={b.id}>
                <div className="a-two-line"><h2>{b.name}</h2><small>{[b.country, b.founded && `since ${b.founded}`].filter(Boolean).join(', ')}</small></div>
                <div className="a-row-thumbs">{pictured.slice(0, 5).map(p => <Thumb key={p.id} product={p} />)}</div>
                <span>{count(own.length, 'perfume')}</span>
                <div className="a-row-actions"><button type="button" className="text-btn" onClick={() => setEditing(b)}>Edit<span className="sr-only"> {b.name}</span></button><button type="button" className="text-btn a-out" onClick={() => setLeaving(b)}>Delete<span className="sr-only"> {b.name}</span></button></div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
