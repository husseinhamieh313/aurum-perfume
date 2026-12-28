import React from 'react';

const STAR = 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z';

const Star = ({ on }) => <svg viewBox="0 0 24 24" className={on ? 'star is-on' : 'star'} aria-hidden="true"><path d={STAR} /></svg>;

export function Stars({ rating }) {
  return <span className="stars" role="img" aria-label={`${rating} out of 5`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} on={n <= Math.round(rating)} />)}</span>;
}

export function StarInput({ value, onChange, name }) {
  return (
    <fieldset className="stars stars-input">
      <legend>Your rating</legend>
      {[1, 2, 3, 4, 5].map(n => (
        <label key={n}>
          <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} />
          <span className="sr-only">{n} out of 5</span>
          <Star on={n <= value} />
        </label>
      ))}
    </fieldset>
  );
}
