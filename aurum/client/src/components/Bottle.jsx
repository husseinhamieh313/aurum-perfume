import React, { forwardRef, useState } from 'react';
import { studioOf } from '../lib/studio';

/* A product picture. With `studio` it is the cutout standing in the house studio, in its own colour,
   when there is one. Otherwise it is the product's photograph, and failing that its name. */
const Bottle = forwardRef(function Bottle({ product, src, eager = false, studio = false, className = '' }, ref) {
  const [lost, setLost] = useState([]);
  const set = studio ? studioOf(product) : null;
  const standing = set && !lost.includes(set.src);
  const image = standing ? set.src : src || product.images?.[0];
  return (
    <div ref={ref} className={`bottle ${standing ? 'is-standing' : ''} ${className}`} style={standing ? { '--tone': set.deep, '--tone-glow': set.glow } : undefined}>
      {standing && <img className="bottle-mirror" src={image} alt="" aria-hidden="true" loading={eager ? 'eager' : 'lazy'} />}
      {image && !lost.includes(image)
        ? <img src={image} alt={`${product.name} by ${product.brand_name || 'AURUM'}`} loading={eager ? 'eager' : 'lazy'} onError={() => setLost(l => [...l, image])} />
        : <span className="bottle-name" aria-hidden="true">{product.name}</span>}
    </div>
  );
});
export default Bottle;
