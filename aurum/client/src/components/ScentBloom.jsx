import React from 'react';
import { useInView } from '../lib/motion';

const PETALS = [
  ['spring', 'Spring'], ['summer', 'Summer'], ['day', 'Day'], ['projection', 'Projection'], ['night', 'Night'], ['fall', 'Autumn'], ['winter', 'Winter'],
];

/* Seven petals, one per quality, each as long as its score out of 10. */
export default function ScentBloom({ profile }) {
  const [ref, seen] = useInView();
  const val = k => Math.max(0, Math.min(10, Number(profile?.[k] ?? 5)));
  return (
    <figure ref={ref} className={`bloom ${seen ? 'is-in' : ''}`}>
      <svg viewBox="-210 -190 420 380" role="img" aria-label={`Scent profile out of 10: ${PETALS.map(([k, l]) => `${l} ${val(k)}`).join(', ')}`}>
        {[5, 10].map(r => <circle key={r} r={18 + r * 11.5} className="bloom-ring" />)}
        {PETALS.map(([k, label], i) => {
          const angle = (i / PETALS.length) * 360;
          const len = 18 + val(k) * 11.5, w = len * 0.24;
          const a = ((angle - 90) * Math.PI) / 180;
          return (
            <g key={k}>
              <g transform={`rotate(${angle})`}>
                <path className="petal" style={{ '--i': i }} d={`M0 0C${-w} ${-len * 0.35} ${-w} ${-len * 0.8} 0 ${-len}C${w} ${-len * 0.8} ${w} ${-len * 0.35} 0 0Z`} />
              </g>
              <text x={Math.cos(a) * 165} y={Math.sin(a) * 160} textAnchor="middle" className="bloom-label">{label}<tspan className="bloom-num" x={Math.cos(a) * 165} dy="17">{val(k)}</tspan></text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
