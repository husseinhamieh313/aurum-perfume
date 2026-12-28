import { createContext, useContext } from 'react';

/* What every admin page shares: { products, brands, orders, users, messages, refresh, act, toast }. */
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

export const LOW = 10;
export const isLow = p => p.stock > 0 && p.stock <= LOW;
export const isOut = p => p.stock <= 0;

export const STATUSES = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
/* The one thing to do next with an order. */
export const NEXT = { Confirmed: ['Processing', 'Start preparing'], Processing: ['Shipped', 'Mark as shipped'], Shipped: ['Delivered', 'Mark as delivered'] };
export const isOpen = o => o.status === 'Confirmed' || o.status === 'Processing';
export const PAYMENT = { cod: 'Cash on delivery', card: 'Card', wish: 'Wish Pay' };

export function itemsOf(order) {
  if (Array.isArray(order.items)) return order.items;
  try { return JSON.parse(order.items || '[]') || []; } catch { return []; }
}
export const pieces = order => itemsOf(order).reduce((n, i) => n + (Number(i.qty) || 1), 0);

export const cash = n => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* The shop stores plain days ("2026-12-28"); reviews carry a full time. */
export function day(s) {
  if (!s) return '';
  const d = new Date(s.length === 10 ? `${s}T12:00` : s);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
}

/* Cancelled orders bring in nothing, so no figure counts them. */
export const sold = orders => orders.filter(o => o.status !== 'Cancelled');

export function salesByMonth(orders, months = 6) {
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const inside = sold(orders).filter(o => (o.created || '').startsWith(key));
    return { key, short: d.toLocaleString('en-US', { month: 'short' }), long: d.toLocaleString('en-US', { month: 'long' }), orders: inside.length, total: inside.reduce((s, o) => s + Number(o.total || 0), 0) };
  });
}

/* [{ product, qty }], most sold first. Perfumes that have since been deleted are left out. */
export function bestSellers(orders, products) {
  const qty = new Map();
  sold(orders).forEach(o => itemsOf(o).forEach(i => qty.set(i.id, (qty.get(i.id) || 0) + (Number(i.qty) || 1))));
  return products.filter(p => qty.has(p.id)).map(product => ({ product, qty: qty.get(product.id) })).sort((a, b) => b.qty - a.qty);
}
