import React from 'react';
import { useStore } from '../context/StoreContext';
import Icon from './Icon';

export default function SaveButton({ product }) {
  const { saved, toggleSaved } = useStore();
  const on = saved.includes(product.id);
  return (
    <button type="button" className={`save ${on ? 'is-on' : ''}`} aria-pressed={on} aria-label={`Save ${product.name}`} onClick={() => toggleSaved(product.id)}>
      <Icon name="heart" size={20} filled={on} />
    </button>
  );
}
