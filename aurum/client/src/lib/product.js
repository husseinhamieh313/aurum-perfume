export function parseImages(raw) {
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw || '[]') || []; } catch { return []; }
}

export function sizesOf(p) {
  return [
    { key: 'tester', label: 'Tester', price: +p.price_tester },
    { key: 'ml50', label: '50 ml', price: +p.price_50 },
    { key: 'ml100', label: '100 ml', price: +p.price_100 },
  ].filter(s => s.price > 0);
}

export const notesOf = p => (p.notes || '').split(',').map(n => n.trim()).filter(Boolean);

export const money = n => {
  const v = Number(n) || 0;
  return `$${Number.isInteger(v) ? v : v.toFixed(2)}`;
};

export const CATEGORIES = [['men', 'Men'], ['women', 'Women'], ['unisex', 'Unisex']];

/* The admin leaves every value at 5 until someone sets the sliders. */
export const hasProfile = p => Object.values(p.scent_profile || {}).some(v => Number(v) !== 5);
