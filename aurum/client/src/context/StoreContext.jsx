import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';
import { useAuth } from './AuthContext';
import { expectFilm, filmLoaded, shouldOpenWithFilm } from '../lib/film';
import { pickLeads } from '../lib/leads';
import { parseImages } from '../lib/product';
import { HOUSE_ROOM, knownRoom, readRooms } from '../lib/room';

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

const readSaved = () => { try { return JSON.parse(localStorage.getItem('aurum_wishlist') || '[]'); } catch { return []; } };

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [status, setStatus] = useState('loading');
  const [rooms, setRooms] = useState({});
  const [saved, setSaved] = useState(readSaved);
  const [toast, setToast] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const { pathname } = useLocation();
  const [filmOpen, setFilmOpen] = useState(() => { const open = shouldOpenWithFilm(pathname); if (open) expectFilm(); return open; });

  // The first film plays alone: the page behind it is only built once the film has ended. A replay covers a page that is already there.
  const [behindFilm, setBehindFilm] = useState(filmOpen);
  const raiseCurtain = useCallback(() => setBehindFilm(false), []);

  const { syncCart } = useAuth();

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [p, b] = await Promise.all([api.get('/products'), api.get('/brands')]);
      const list = p.data.map(x => ({ ...x, images: parseImages(x.images) }));
      await filmLoaded();
      setProducts(list); syncCart(list); setBrands(b.data); setStatus('ready');
      const withPhoto = list.filter(x => x.images[0]);
      const ready = Object.fromEntries(withPhoto.filter(x => knownRoom(x.images[0])).map(x => [x.id, knownRoom(x.images[0])]));
      setRooms(ready);
      // Fetch the hero's first photograph now, so it is waiting when the film ends.
      const first = pickLeads(list, ready)[0];
      if (first) { const img = new Image(); img.crossOrigin = 'anonymous'; img.src = first.images[0]; }
      const read = await readRooms(withPhoto.map(x => x.images[0]));
      setRooms(Object.fromEntries(withPhoto.map((x, i) => [x.id, read[i]])));
    } catch { setStatus('failed'); }
  }, [syncCart]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const sync = e => { if (e.key === 'aurum_wishlist') setSaved(readSaved()); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const toggleSaved = useCallback(id => setSaved(list => {
    const next = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
    localStorage.setItem('aurum_wishlist', JSON.stringify(next));
    return next;
  }), []);

  const notify = useCallback((msg, type = 'info') => setToast({ msg, type, key: Date.now() }), []);
  const roomOf = useCallback(id => rooms[id] || HOUSE_ROOM, [rooms]);

  const value = useMemo(() => ({
    products, brands, status, reload: load, rooms, roomOf, roomsReady: Object.keys(rooms).length > 0,
    saved, toggleSaved, toast, setToast, notify, bagOpen, setBagOpen, filmOpen, setFilmOpen, behindFilm, raiseCurtain,
  }), [products, brands, status, load, rooms, roomOf, saved, toggleSaved, toast, notify, bagOpen, filmOpen, behindFilm, raiseCurtain]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
