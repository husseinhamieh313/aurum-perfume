/* Five photographed, in-stock bottles whose colours sit as far apart as possible, for the hero. */
export function pickLeads(products, rooms) {
  const pool = products.filter(p => p.stock > 0 && rooms[p.id] && rooms[p.id].luma < 0.62);
  if (!pool.length) return products.filter(p => rooms[p.id]).slice(0, 5);
  const gap = (a, b) => { const d = Math.abs(rooms[a.id].hue - rooms[b.id].hue); return Math.min(d, 360 - d); };
  const picks = [pool.reduce((a, b) => (rooms[a.id].luma <= rooms[b.id].luma ? a : b))];
  while (picks.length < Math.min(5, pool.length)) {
    const rest = pool.filter(p => !picks.includes(p));
    const far = p => Math.min(...picks.map(q => gap(p, q)));
    picks.push(rest.reduce((a, b) => (far(a) >= far(b) ? a : b)));
  }
  return picks;
}
