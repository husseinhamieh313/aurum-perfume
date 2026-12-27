import React, { useId } from 'react';

export default function Field({ label, value, onChange, multiline, options, hint, ...rest }) {
  const id = useId();
  const shared = { id, value, onChange: e => onChange(e.target.value), 'aria-describedby': hint ? `${id}-h` : undefined, ...rest };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {options ? <select {...shared}>{options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}</select>
        : multiline ? <textarea rows={5} {...shared} /> : <input {...shared} />}
      {hint && <p id={`${id}-h`} className="muted">{hint}</p>}
    </div>
  );
}
