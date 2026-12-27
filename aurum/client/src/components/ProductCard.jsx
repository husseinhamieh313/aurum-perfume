import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useGo } from '../lib/motion';
import { money, sizesOf } from '../lib/product';
import { wearRoom } from '../lib/room';
import useAddToBag from '../lib/useAddToBag';
import Bottle from './Bottle';
import SaveButton from './SaveButton';

export default function ProductCard({ product, tint = false, morphs = false }) {
  const { roomOf } = useStore();
  const go = useGo();
  const add = useAddToBag();
  const photo = useRef(null);
  const sizes = sizesOf(product);
  const soldOut = product.stock <= 0;
  const to = `/perfume/${product.id}`;
  const open = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(to, photo.current); };
  return (
    <article className="card" style={morphs ? { viewTransitionName: `card-${product.id}` } : undefined}
      onPointerEnter={tint ? e => e.pointerType === 'mouse' && wearRoom(roomOf(product.id)) : undefined}>
      <Link to={to} onClick={open} className="card-link">
        <Bottle studio ref={photo} product={product} />
        <h3>{product.name}</h3>
        <p className="card-house">{product.brand_name}</p>
        <p className="card-price">{soldOut ? 'Out of stock' : sizes.length ? `From ${money(sizes[0].price)}` : ''}</p>
      </Link>
      <SaveButton product={product} />
      {!soldOut && sizes[0] && (
        <button type="button" className="card-add" onClick={() => add(product, sizes[0])}>Add {sizes[0].label.toLowerCase()} to bag</button>
      )}
    </article>
  );
}
