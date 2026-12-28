import React, { useEffect, useRef } from 'react';
import Bottle from '../components/Bottle';
import Icon from '../components/Icon';
import { studioOf } from '../lib/studio';

export function PageHead({ title, note, children }) {
  return (
    <header className="a-head">
      <div><h1>{title}</h1>{note && <p className="muted">{note}</p>}</div>
      {children && <div className="a-head-actions">{children}</div>}
    </header>
  );
}

/* A small picture of a perfume, or its initial while it has none. */
export function Thumb({ product }) {
  const pictured = studioOf(product) || product.images?.[0];
  return <span className="a-thumb" aria-hidden="true">{pictured ? <Bottle product={product} studio /> : <span className="a-initial">{product.name?.[0]}</span>}</span>;
}

export const Status = ({ status }) => <span className={`a-status is-${(status || 'Confirmed').toLowerCase()}`}>{status}</span>;

export function Search({ value, onChange, label }) {
  return <div className="a-search"><Icon name="search" size={20} /><input type="search" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} /></div>;
}

/* options: [[value, label, count?]] */
export function Choice({ name, legend, options, value, onChange }) {
  return (
    <fieldset className="chips a-choice">
      <legend className="sr-only">{legend}</legend>
      {options.map(([v, label, n]) => (
        <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{label}{n !== undefined && <small>{n}</small>}</span></label>
      ))}
    </fieldset>
  );
}

export const Empty = ({ title, children }) => <div className="a-empty"><p className="lead">{title}</p>{children && <p className="muted">{children}</p>}</div>;

export function Dialog({ title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`a-dialog ${wide ? 'is-wide' : ''}`} aria-labelledby="a-dialog-title" onCancel={e => { e.preventDefault(); onClose(); }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="a-dialog-body">
        <header><h2 id="a-dialog-title">{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, action, onConfirm, onClose, children }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className="row a-dialog-actions">
        <button type="button" className="btn a-danger" onClick={() => { onConfirm(); onClose(); }}>{action}</button>
        <button type="button" className="btn" autoFocus onClick={onClose}>Keep it</button>
      </div>
    </Dialog>
  );
}
