import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { pickLeads } from '../lib/leads';
import { prefersStill, useGo } from '../lib/motion';
import { money, sizesOf } from '../lib/product';
import { HOUSE_ROOM, wearRoom } from '../lib/room';
import Icon from './Icon';
import VapourStage from './VapourStage';

const HOLD = 7500;

export default function Hero() {
  const { products, rooms, roomsReady, status } = useStore();
  const go = useGo();
  // The choice stays put once made, even when colours of newer photos arrive later.
  const chosen = useRef([]);
  const leads = useMemo(() => {
    if (!chosen.current.length && roomsReady) chosen.current = pickLeads(products, rooms).map(p => p.id);
    return chosen.current.map(id => products.find(p => p.id === id)).filter(Boolean);
  }, [products, rooms, roomsReady]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersStill());
  const [onScreen, setOnScreen] = useState(true);
  const root = useRef(null);
  const lead = leads[i];

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.5 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (onScreen) wearRoom(lead ? rooms[lead.id] : HOUSE_ROOM); }, [lead, onScreen, rooms]);
  useEffect(() => {
    if (!playing || !onScreen || leads.length < 2) return;
    const t = setTimeout(() => setI(n => (n + 1) % leads.length), HOLD);
    return () => clearTimeout(t);
  }, [i, playing, onScreen, leads.length]);

  const slide = lead ? { src: lead.images[0], room: rooms[lead.id] }
    : status !== 'loading' && !roomsReady ? { src: `${import.meta.env.BASE_URL}background-aurum.jpeg`, room: HOUSE_ROOM } : null;

  return (
    <section ref={root} className="hero">
      <VapourStage slide={slide} />
      <div className="hero-copy">
        <h1><span><span>The art</span></span> <span><span>of scent</span></span></h1>
        <p>Curated fragrances from the world’s most prestigious houses.</p>
        <div className="row">
          <Link to="/shop" className="btn btn-gold">Explore the collection</Link>
          <Link to="/track" className="btn">Track an order</Link>
        </div>
      </div>
      {lead && (
        <div className="hero-bar">
          <div className="hero-picks" role="group" aria-label="Featured perfumes">
            {leads.map((p, n) => (
              <button type="button" key={p.id} aria-pressed={n === i} onClick={() => { setPlaying(false); setI(n); }}>
                {p.name}
                {n === i && playing && onScreen && <span className="hero-tick" key={i} style={{ animationDuration: `${HOLD}ms` }} />}
              </button>
            ))}
            {leads.length > 1 && <button type="button" className="hero-pause" aria-label={playing ? 'Pause the changing pictures' : 'Play the changing pictures'} onClick={() => setPlaying(v => !v)}><Icon name={playing ? 'pause' : 'play'} size={18} /></button>}
          </div>
          <Link key={lead.id} className="hero-now" to={`/perfume/${lead.id}`} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/perfume/${lead.id}`); }}>
            <span>See {lead.name}</span>
            <span className="muted">{lead.brand_name}{sizesOf(lead)[0] ? `, from ${money(sizesOf(lead)[0].price)}` : ''}</span>
          </Link>
        </div>
      )}
    </section>
  );
}
