import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Bottle from '../components/Bottle';
import Reviews from '../components/Reviews';
import SaveButton from '../components/SaveButton';
import ScentBloom from '../components/ScentBloom';
import ScentStory from '../components/ScentStory';
import { useStore } from '../context/StoreContext';
import { useGo } from '../lib/motion';
import { CATEGORIES, hasProfile, money, notesOf, sizesOf } from '../lib/product';
import { wearRoom } from '../lib/room';
import { studioOf } from '../lib/studio';
import useAddToBag from '../lib/useAddToBag';

export default function ProductPage() {
  const { id } = useParams();
  const { products, status, roomOf, rooms } = useStore();
  const product = products.find(p => String(p.id) === id);
  useEffect(() => { if (product) wearRoom(roomOf(product.id)); }, [product, roomOf, rooms]);
  if (!product) {
    return <div className="page wrap state">{status === 'loading' ? <p>Fetching the bottle…</p> : <><p>We could not find that perfume.</p><Link to="/shop" className="btn">See the collection</Link></>}</div>;
  }
  return <Product key={product.id} product={product} />;
}

function Product({ product }) {
  const { products } = useStore();
  const add = useAddToBag();
  const go = useGo();
  const sizes = sizesOf(product);
  const [size, setSize] = useState(sizes[1] || sizes[0]);
  const [shot, setShot] = useState(0);
  const [mine, setMine] = useState([]);
  const file = useRef(null);
  const shots = [...product.images, ...mine];
  const notes = notesOf(product);
  const story = notes.length > 0 && studioOf(product);
  const soldOut = product.stock <= 0;
  const who = CATEGORIES.find(([k]) => k === product.category)?.[1];
  const shelf = products.filter(p => p.images[0]);
  const next = shelf[(shelf.indexOf(product) + 1) % shelf.length];

  const addPhotos = e => {
    const urls = [...e.target.files].map(f => URL.createObjectURL(f));
    if (urls.length) { setMine(m => [...m, ...urls]); setShot(shots.length); }
    e.target.value = '';
  };

  return (<>
    <article className="product">
      <div className="product-photo">
        <Bottle product={product} src={shots[shot]} key={shots[shot]} eager />
        <div className="shots">
          {shots.length > 1 && shots.map((s, i) => <button type="button" key={s} aria-label={`Photo ${i + 1}`} aria-pressed={i === shot} onClick={() => setShot(i)}><img src={s} alt="" /></button>)}
          <button type="button" className="text-btn" onClick={() => file.current.click()}>Add your photo</button>
          <input ref={file} type="file" accept="image/*" multiple hidden onChange={addPhotos} />
        </div>
      </div>
      <div className="product-info">
        <div className="product-title">
          <h1>{product.name}</h1>
          <SaveButton product={product} />
        </div>
        <p className="product-house"><Link to={`/shop?house=${product.brand_id}`}>{product.brand_name}</Link>{who && <span className="muted">For {product.category === 'unisex' ? 'everyone' : who.toLowerCase()}</span>}</p>
        {product.description && <p className="product-text">{product.description}</p>}
        {sizes.length > 0 && (
          <fieldset className="sizes">
            <legend>Size</legend>
            {sizes.map(s => (
              <label key={s.key}><input type="radio" name="size" checked={size?.key === s.key} onChange={() => setSize(s)} /><span><b>{s.label}</b>{money(s.price)}</span></label>
            ))}
          </fieldset>
        )}
        <button type="button" className="btn btn-gold btn-wide" disabled={soldOut || !size} onClick={() => add(product, size)}>{soldOut ? 'Out of stock' : `Add to bag, ${money(size?.price)}`}</button>
        {!soldOut && <p className="muted">{product.stock <= 10 ? `Only ${product.stock} left` : `${product.stock} in stock`}</p>}
      </div>
    </article>
    {story && <ScentStory product={product} />}
    {((notes.length > 0 && !story) || hasProfile(product)) && (
      <section className={`scent wrap ${story ? 'is-solo' : ''}`}>
        {notes.length > 0 && !story && <div><h2>What you smell</h2><ul className="notes">{notes.map((n, i) => <li key={n} style={{ '--i': i }}>{n}</li>)}</ul></div>}
        {hasProfile(product) && <div><h2>When it shines</h2><ScentBloom profile={product.scent_profile} /></div>}
      </section>
    )}
    <Reviews productId={product.id} heading={`${product.name}, reviewed`} />
    {next && next !== product && (
      <a className="next" href={`/perfume/${next.id}`} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/perfume/${next.id}`, e.currentTarget.querySelector('.bottle')); }}>
        <Bottle product={next} />
        <span className="muted">Next on the shelf</span>
        <span className="next-name">{next.name}</span>
      </a>
    )}
  </>);
}
