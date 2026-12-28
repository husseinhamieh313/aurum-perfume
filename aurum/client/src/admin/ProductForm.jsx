import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Bottle from '../components/Bottle';
import Field from '../components/Field';
import Icon from '../components/Icon';
import { readPhoto } from '../lib/photo';
import { CATEGORIES, sizesOf } from '../lib/product';
import { studioOf } from '../lib/studio';
import { cash, useAdmin } from './shop';
import { PageHead } from './ui';

const MAX = 5;
const SCORES = [
  ['How far it carries', [['projection', 'Projection']]],
  ['Seasons', [['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Autumn'], ['winter', 'Winter']]],
  ['Time of day', [['day', 'Day'], ['night', 'Night']]],
];
const EVEN = { projection: 5, summer: 5, winter: 5, fall: 5, spring: 5, day: 5, night: 5 };

export default function ProductForm({ product }) {
  const { brands, act, toast } = useAdmin();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: product?.name || '', brand_id: product?.brand_id || '', category: product?.category || 'men', stock: product?.stock ?? 0,
    description: product?.description || '', notes: product?.notes || '',
    price_tester: product?.price_tester || '', price_50: product?.price_50 || '', price_100: product?.price_100 || '',
    images: product?.images || [], scent_profile: { ...EVEN, ...product?.scent_profile },
  });
  const [link, setLink] = useState('');
  const [saving, setSaving] = useState(false);
  const picker = useRef(null);
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const addPhotos = more => setForm(f => ({ ...f, images: [...f.images, ...more].slice(0, MAX) }));
  const shown = { ...form, name: form.name || 'New perfume', brand_name: brands.find(b => b.id === Number(form.brand_id))?.name };
  const cutout = studioOf(shown);

  const pick = async e => {
    const files = [...e.target.files];
    e.target.value = '';
    try { addPhotos(await Promise.all(files.map(readPhoto))); } catch (x) { toast(x.message, 'error'); }
  };
  const addLink = () => { if (link.trim()) { addPhotos([link.trim()]); setLink(''); } };

  const save = async e => {
    e.preventDefault();
    setSaving(true);
    const body = { ...form, name: form.name.trim(), brand_id: Number(form.brand_id), stock: Number(form.stock) || 0, price_tester: Number(form.price_tester) || 0, price_50: Number(form.price_50) || 0, price_100: Number(form.price_100) || 0 };
    const ok = await act(() => (product ? api.put(`/products/${product.id}`, body) : api.post('/products', body)), product ? `${body.name} is saved` : `${body.name} is in the shop`);
    if (ok) navigate('/admin/products'); else setSaving(false);
  };

  return (
    <form onSubmit={save}>
      <PageHead title={product ? product.name : 'Add a perfume'}><Link className="text-btn" to="/admin/products">Back to products</Link></PageHead>
      <div className="a-form">
        <div>
          <section>
            <h2>The perfume</h2>
            <div className="two">
              <Field label="Name" value={form.name} onChange={set('name')} required />
              <Field label="Brand" value={form.brand_id} onChange={set('brand_id')} options={[['', 'Choose a brand'], ...brands.map(b => [b.id, b.name])]} required />
              <Field label="For" value={form.category} onChange={set('category')} options={CATEGORIES} />
              <Field label="Bottles in stock" type="number" inputMode="numeric" min={0} step={1} value={form.stock} onChange={set('stock')} />
            </div>
            <Field label="Description" multiline value={form.description} onChange={set('description')} />
            <Field label="Scent notes" value={form.notes} onChange={set('notes')} placeholder="Rose, Sandalwood, Musk" hint="Separate them with commas. To place them yourself: Top: Apple; Heart: Jasmine; Base: Vanilla" />
          </section>
          <section>
            <h2>Prices</h2>
            <div className="a-three">
              {[['price_tester', 'Tester, in $'], ['price_50', '50 ml, in $'], ['price_100', '100 ml, in $']].map(([k, l]) => <Field key={k} label={l} type="number" inputMode="decimal" min={0} step={0.01} value={form[k]} onChange={set(k)} />)}
            </div>
            <p className="muted">Leave a size empty and the shop does not offer it.</p>
          </section>
          <section>
            <h2>Scent scores</h2>
            <p className="muted">From 0, not at all, to 10, perfect. The scent finder and the perfume's page use them.</p>
            {SCORES.map(([title, rows]) => (
              <fieldset key={title} className="a-scores">
                <legend>{title}</legend>
                {rows.map(([k, label]) => (
                  <label key={k}><span>{label}</span>
                    <input type="range" min={0} max={10} step={1} value={form.scent_profile[k]} style={{ '--at': `${form.scent_profile[k] * 10}%` }} onChange={e => set('scent_profile')({ ...form.scent_profile, [k]: Number(e.target.value) })} />
                    <output>{form.scent_profile[k]}</output>
                  </label>
                ))}
              </fieldset>
            ))}
          </section>
        </div>
        <aside>
          <div className="a-preview">
            <Bottle key={form.images[0] || shown.name} product={shown} studio />
            <p className="a-two-line"><b>{shown.name}</b><small>{shown.brand_name}</small></p>
            <p>{sizesOf(form).map(s => cash(s.price)).join(' / ')}</p>
          </div>
          <h2>Photos</h2>
          {cutout && <p className="muted">On the shelf this perfume shows its studio bottle, as above. Your photos appear where the shop uses the photograph.</p>}
          <ul className="a-photos">
            {form.images.map((src, i) => (
              <li key={i} className={i === 0 ? 'is-first' : ''}>
                <button type="button" aria-label={i ? `Make photo ${i + 1} the main one` : 'Main photo'} disabled={i === 0} onClick={() => set('images')([src, ...form.images.filter((_, x) => x !== i)])}><img src={src} alt="" /></button>
                <button type="button" className="a-photo-off" aria-label={`Remove photo ${i + 1}`} onClick={() => set('images')(form.images.filter((_, x) => x !== i))}><Icon name="close" size={16} /></button>
              </li>
            ))}
            {form.images.length < MAX && <li><button type="button" className="a-photo-add" aria-label="Add photos from this device" onClick={() => picker.current.click()}><Icon name="plus" /></button></li>}
          </ul>
          <input ref={picker} type="file" accept="image/*" multiple hidden onChange={pick} />
          <p className="muted">Up to {MAX}. The first is the main one; press another to move it to the front.</p>
          {form.images.length < MAX && (
            <div className="a-link">
              <Field label="Or paste a photo's web address" type="url" value={link} onChange={setLink} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }} />
              <button type="button" className="btn" onClick={addLink}>Add</button>
            </div>
          )}
        </aside>
      </div>
      <div className="a-save">
        <button className="btn btn-gold" disabled={saving}>{saving ? 'Saving' : product ? 'Save changes' : 'Put it in the shop'}</button>
        <Link className="text-btn" to="/admin/products">Cancel</Link>
      </div>
    </form>
  );
}
