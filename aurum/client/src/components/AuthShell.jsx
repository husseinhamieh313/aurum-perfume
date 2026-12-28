import React, { useEffect, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { wearRoom } from '../lib/room';
import Bottle from './Bottle';

/* Sign-in and register share one frame: the form beside a bottle from the shelf. */
export default function AuthShell({ title, children }) {
  const { products, rooms } = useStore();
  const face = useMemo(() => products.find(p => p.stock > 0 && rooms[p.id]?.luma < 0.5), [products, rooms]);
  useEffect(() => { wearRoom(face && rooms[face.id]); }, [face, rooms]);
  return (
    <div className="auth">
      <div className="auth-form"><h1>{title}</h1>{children}</div>
      <div className="auth-face" aria-hidden="true">{face && <Bottle product={face} />}</div>
    </div>
  );
}
