import React from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function WishlistPage() {
  const { products, saved, status } = useStore();
  const list = products.filter(p => saved.includes(p.id));
  return (
    <div className="page wrap">
      <h1>Saved perfumes</h1>
      {status === 'failed' && <p className="state">Your saved perfumes could not be loaded just now.</p>}
      {status === 'ready' && list.length === 0 && <div className="state"><p>Tap the heart on a perfume to keep it here.</p><Link to="/shop" className="btn">Explore the collection</Link></div>}
      <div className="grid">{list.map(p => <ProductCard key={p.id} product={p} tint />)}</div>
    </div>
  );
}
