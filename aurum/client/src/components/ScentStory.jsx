import React from 'react';
import { pyramidOf } from '../lib/product';
import { studioOf } from '../lib/studio';

const TIERS = {
  top: ['Top notes', 'The first breath'],
  heart: ['Heart notes', 'Once it settles'],
  base: ['Base notes', 'What stays on skin'],
};

/* The bottle holds still while the page scrolls, and its notes open around it, one ring at a time.
   The scroll part is CSS; without it the finished picture is shown. */
export default function ScentStory({ product }) {
  const tiers = pyramidOf(product);
  const cut = studioOf(product).src;
  const step = 84 / tiers.length;
  return (
    <section className="story" style={{ '--tiers': tiers.length }} aria-labelledby="story-title">
      <div className="story-pin">
        <h2 id="story-title">How it unfolds</h2>
        <div className="story-stage">
          {tiers.map(([k], i) => <Ring key={k} tier={k} side="back" from={4 + i * step} step={step} />)}
          <div className="story-bottle">
            <img className="bottle-mirror" src={cut} alt="" aria-hidden="true" />
            <img src={cut} alt={`${product.name} by ${product.brand_name}`} />
            <span className="story-shine" style={{ maskImage: `url("${cut}")`, WebkitMaskImage: `url("${cut}")` }} />
          </div>
          {tiers.map(([k], i) => <Ring key={k} tier={k} side="front" from={4 + i * step} step={step} />)}
        </div>
        <ol className="story-tiers">
          {tiers.map(([k, notes], i) => (
            <li key={k} className={`tier tier-${k}`} style={{ '--from': `${4 + i * step}%`, '--to': `${4 + (i + 0.45) * step}%` }}>
              <p className="tier-name"><b>{TIERS[k][0]}</b> <span>{TIERS[k][1]}</span></p>
              <ul>
                {notes.map((n, j) => <li key={n} className={j % 2 ? 'is-right' : 'is-left'} style={{ '--from': `${4 + (i + 0.08 + j * 0.11) * step}%`, '--to': `${4 + (i + 0.46 + j * 0.11) * step}%` }}>{n}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* Half an ellipse: the back half passes behind the glass, the front half in front of it. */
function Ring({ tier, side, from, step }) {
  return (
    <svg className={`ring ring-${tier} ring-${side}`} viewBox="0 0 400 80" aria-hidden="true" style={{ '--from': `${from}%`, '--to': `${from + step * 0.6}%` }}>
      <path pathLength="1" d={side === 'back' ? 'M1 40A199 39 0 0 1 399 40' : 'M399 40A199 39 0 0 1 1 40'} />
    </svg>
  );
}
