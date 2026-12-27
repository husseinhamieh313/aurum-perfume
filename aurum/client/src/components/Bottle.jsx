import React, { forwardRef, useState } from 'react';

/* A product photograph. A product without one gets its name set as the picture. */
const Bottle = forwardRef(function Bottle({ product, src, eager = false, className = '' }, ref) {
  const image = src || product.images?.[0];
  const [broken, setBroken] = useState(false);
  return (
    <div ref={ref} className={`bottle ${className}`}>
      {image && !broken
        ? <img src={image} alt={`${product.name} by ${product.brand_name || 'AURUM'}`} loading={eager ? 'eager' : 'lazy'} onError={() => setBroken(true)} />
        : <span className="bottle-name" aria-hidden="true">{product.name}</span>}
    </div>
  );
});
export default Bottle;
