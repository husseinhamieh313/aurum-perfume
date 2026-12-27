import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { prefersStill, useGo } from '../lib/motion';
import { money, sizesOf } from '../lib/product';
import { HOUSE_ROOM, wearRoom } from '../lib/room';
import Icon from './Icon';
import VapourStage from './VapourStage';

const HOLD = 7500;

/* Five photographed, in-stock bottles whose colours sit as far apart as possible. */
function pickLeads(products, rooms) {
  const pool = products.filter(p => p.stock > 0 && rooms[p.id] && rooms[p.id].luma < 0.62);
  if (!pool.length) return products.filter(p => rooms[p.id]).slice(0, 5);
  const gap = (a, b) => { const d = Math.abs(rooms[a.id].hue - rooms[b.id].hue); return Math.min(d, 360 - d); };
  const picks = [pool.reduce((a, b) => (rooms[a.id].luma <= rooms[b.id].luma ? a : b))];
  while (picks.length < Math.min(5, pool.length)) {
    const rest = pool.filter(p => !picks.includes(p));
    const far = p => Math.min(...picks.map(q => gap(p, q)));
    picks.push(rest.reduce((a, b) => (far(a) >= far(b) ? a : b)));
  }
  return picks;
}

export default function Hero() {
  const { products, rooms, roomsReady, status } = useStore();
  const go = useGo();
  const leads = useMemo(() => (roomsReady ? pickLeads(products, rooms) : []), [products, rooms, roomsReady]);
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
