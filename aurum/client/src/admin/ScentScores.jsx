import React from 'react';

export const SCORES = [
  ['How far it carries', [['projection', 'Projection']]],
  ['Seasons', [['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Autumn'], ['winter', 'Winter']]],
  ['Time of day', [['day', 'Day'], ['night', 'Night']]],
];
/* What a perfume has until someone sets it. */
export const EVEN = { projection: 5, spring: 5, summer: 5, fall: 5, winter: 5, day: 5, night: 5 };

export default function ScentScores({ value, onChange }) {
  return SCORES.map(([title, rows]) => (
    <fieldset key={title} className="a-scores">
      <legend>{title}</legend>
      {rows.map(([k, label]) => (
        <label key={k}><span>{label}</span>
          <input type="range" min={0} max={10} step={1} value={value[k]} style={{ '--at': `${value[k] * 10}%` }} onChange={e => onChange({ ...value, [k]: Number(e.target.value) })} />
          <output>{value[k]}</output>
        </label>
      ))}
    </fieldset>
  ));
}
