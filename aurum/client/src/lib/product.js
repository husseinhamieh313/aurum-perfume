import { API_URL } from '../api';

/* The server sends its own photos as short addresses, such as /products/7/images/3fa9…; the rest are full links. */
export function parseImages(raw) {
  let list = raw;
  if (!Array.isArray(raw)) { try { list = JSON.parse(raw || '[]') || []; } catch { list = []; } }
  return list.map(s => (s.startsWith('/products/') ? API_URL + s : s));
}

export function sizesOf(p) {
  return [
    { key: 'tester', label: 'Tester', price: +p.price_tester },
    { key: 'ml50', label: '50 ml', price: +p.price_50 },
    { key: 'ml100', label: '100 ml', price: +p.price_100 },
  ].filter(s => s.price > 0);
}

/* Notes are a comma list. The admin can also say which are which:
   "Top: Apple, Bergamot; Heart: Jasmine; Base: Vanilla". */
const LABEL = /^\s*(top|heart|base)(?:\s+notes?)?\s*:/i;
export const notesOf = p => (p.notes || '').split(/[,;]/).map(n => n.replace(LABEL, '').trim()).filter(Boolean);

/* How quickly a material leaves the skin, for lists that carry no labels. Anything not named here sits in the heart. */
const TOP = /bergamot|lemon|orange(?! blossom)|mandarin|grapefruit|lime\b|citrus|neroli|apple|pear\b|lychee|rhubarb|pepper|lavender|mint|cardamom|anise|basil/i;
const BASE = /oud|amber|ambrox|sandalwood|vetiver|cedar|wood|leather|musk|vanilla|patchouli|tonka|tobacco|benzoin|incense|frankincense|labdanum|moss/i;

/* [['top', [...]], ['heart', [...]], ['base', [...]]], leaving out any tier with nothing in it. */
export function pyramidOf(p) {
  const tiers = { top: [], heart: [], base: [] };
  const parts = (p.notes || '').split(';');
  if (parts.some(x => LABEL.test(x))) {
    let at = 'heart';
    parts.forEach(x => { at = x.match(LABEL)?.[1].toLowerCase() || at; tiers[at].push(...notesOf({ notes: x })); });
  } else {
    notesOf(p).forEach(n => tiers[BASE.test(n) ? 'base' : TOP.test(n) ? 'top' : 'heart'].push(n));
  }
  return Object.entries(tiers).filter(([, list]) => list.length);
}

export const money = n => {
  const v = Number(n) || 0;
  return `$${Number.isInteger(v) ? v : v.toFixed(2)}`;
};

export const CATEGORIES = [['men', 'Men'], ['women', 'Women'], ['unisex', 'Unisex']];

/* The admin leaves every value at 5 until someone sets the sliders. */
export const hasProfile = p => Object.values(p.scent_profile || {}).some(v => Number(v) !== 5);
