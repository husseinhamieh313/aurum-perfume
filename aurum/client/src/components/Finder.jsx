import React, { useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { morph, useAtCentre, useGo } from '../lib/motion';
import { hasProfile } from '../lib/product';
import { wearRoom } from '../lib/room';
import Bottle from './Bottle';

const SEASONS = [['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Autumn'], ['winter', 'Winter']];
const HOURS = ['Morning', 'Midday', 'Afternoon', 'Evening', 'Late night'];

function rank(products, season, hour) {
  const night = hour / 4;
  return products
    .map(p => {
      const s = p.scent_profile;
      return { p, score: Math.round((s[season] * 0.55 + (s.day * (1 - night) + s.night * night) * 0.45) * 10) };
    })
    .sort((a, b) => b.score - a.score || a.p.id - b.p.id)
    .slice(0, 5);
}

/* Ranks the shelf by the season and time scores set in the admin. */
export default function Finder() {
  const { products, roomOf } = useStore();
  const pool = useMemo(() => products.filter(p => p.stock > 0 && p.images[0] && hasProfile(p)), [products]);
  const [season, setSeason] = useState('winter');
  const [hour, setHour] = useState(3);
  const [shown, setShown] = useState({ season: 'winter', hour: 3 });
  const top = useMemo(() => rank(pool, shown.season, shown.hour), [pool, shown]);
  const go = useGo();
  const ref = useAtCentre(() => top[0] && wearRoom(roomOf(top[0].p.id)));
  const busy = useRef(0);

  if (pool.length < 5) return null;

  const change = next => {
    setSeason(next.season); setHour(next.hour);
    clearTimeout(busy.current);
    busy.current = setTimeout(() => {
      const list = rank(pool, next.season, next.hour);
      wearRoom(roomOf(list[0].p.id));
      if (list.map(x => x.p.id).join() === top.map(x => x.p.id).join()) setShown(next);
      else morph(() => setShown(next));
    }, 120);
  };

  return (
    <section ref={ref} className="finder wrap" aria-labelledby="finder-title">
      <div className="finder-ask">
        <h2 id="finder-title">When will you wear it?</h2>
        <fieldset className="chips">
          <legend className="sr-only">Season</legend>
          {SEASONS.map(([k, label]) => (
            <label key={k}><input type="radio" name="season" checked={season === k} onChange={() => change({ season: k, hour })} /><span>{label}</span></label>
          ))}
        </fieldset>
        <div className="hour">
          <label htmlFor="hour">Time of day</label>
          <output htmlFor="hour">{HOURS[hour]}</output>
          <input id="hour" type="range" min="0" max="4" step="1" value={hour} aria-valuetext={HOURS[hour]} onChange={e => change({ season, hour: Number(e.target.value) })} />
        </div>
      </div>
      <ol className="finder-row">
        {top.map(({ p, score }) => (
          <li key={p.id} style={{ viewTransitionName: `find-${p.id}` }}>
            <a href={`/perfume/${p.id}`} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/perfume/${p.id}`, e.currentTarget.querySelector('.bottle')); }}>
              <Bottle studio product={p} />
              <span className="finder-name">{p.name}</span>
              <span className="finder-score">{score}% match</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
