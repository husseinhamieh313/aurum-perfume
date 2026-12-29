import api from '../api';
import { brands as BRANDS, products as PRODUCTS } from './data';

/* Answers every API call in the browser. Nothing leaves the page and a refresh resets it. */
const photos = import.meta.glob('../../../../images/*.{jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const photo = name => photos[`../../../../images/${name}.jpeg`];
const today = () => new Date().toISOString().slice(0, 10);
const monthsAgo = n => { const d = new Date(); d.setMonth(d.getMonth() - n, 12); return d.toISOString().slice(0, 10); };

const brandOf = id => db.brands.find(b => b.id === Number(id));
const db = {
  brands: BRANDS.map(b => ({ ...b })),
  products: PRODUCTS.map(({ photo: f, ...p }) => ({ ...p, images: f ? [photo(f)] : [], detail_blocks: [] })),
  users: [{ id: 1, name: 'Admin', email: 'admin@aurum.com', role: 'admin', joined: '2024-01-01' }],
  orders: [], reviews: [],
  // Hidden from the site: these only fill the admin's pages.
  site: [{ id: 1, name: 'Sample reviewer', email: 'reviewer@example.com', rating: 5, title: 'Sample review', body: 'A placeholder, so the page can be seen with something on it.', is_approved: 0, created: new Date().toISOString() }],
  messages: [
    { id: 1, name: 'Sample customer 6', email: 'sample6@example.com', subject: 'Gift wrapping', message: 'Is it possible to have my order wrapped as a gift? This is a sample message.', is_read: 0, created: today() },
    { id: 2, name: 'Sample customer 2', email: 'sample2@example.com', subject: 'Delivery to Tripoli', message: 'How long does delivery to Tripoli take? This is a sample message.', is_read: 1, created: today() },
  ],
  settings: { payment_card_enabled: '1', payment_card_soon: '0', payment_wish_enabled: '1', payment_wish_soon: '0', payment_cod_enabled: '1', payment_cod_soon: '0' },
};
let nextId = 100;

[[5, 8, 1, 'Delivered'], [4, 16, 1, 'Delivered'], [3, 11, 2, 'Delivered'], [2, 19, 1, 'Shipped'], [1, 18, 2, 'Processing'], [0, 20, 1, 'Confirmed'], [0, 16, 2, 'Confirmed']].forEach(([ago, pid, qty, status], i) => {
  const p = db.products.find(x => x.id === pid);
  db.orders.unshift({
    id: `AUR-1000000${i + 1}`, customer: `Sample customer ${i + 1}`, email: `sample${i + 1}@example.com`, status, payment: 'cod', address: 'Sample address, Beirut, 0000, Lebanon', created: monthsAgo(ago),
    total: p.price_100 * qty, items: [{ key: `${pid}-ml100`, id: pid, name: p.name, brand_name: brandOf(p.brand_id).name, sizeLabel: '100 ml', price: p.price_100, qty, images: p.images }],
  });
});

const fail = (status, error) => { throw { status, data: { error } }; };
const full = p => ({ ...p, brand_name: brandOf(p.brand_id)?.name, brand_country: brandOf(p.brand_id)?.country });
const summary = list => ({ reviews: list, count: list.length, avg: list.length ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1)) : 0 });
const find = (list, id) => list.find(x => String(x.id) === String(id)) || fail(404, 'Not found');
const drop = (key, id) => { db[key] = db[key].filter(x => String(x.id) !== String(id)); return { success: true }; };
const review = (list, body) => { const r = { ...body, id: nextId++, is_approved: 1, created: new Date().toISOString() }; list.unshift(r); return r; };

const ROUTES = [
  ['get', /^\/products$/, () => [...db.products].sort((a, b) => b.created.localeCompare(a.created)).map(full)],
  ['get', /^\/products\/(\d+)$/, id => full(find(db.products, id))],
  ['post', /^\/products$/, body => { const p = { ...body, brand_id: Number(body.brand_id), id: nextId++, created: today() }; db.products.push(p); return full(p); }],
  ['put', /^\/products\/(\d+)$/, (id, body) => full(Object.assign(find(db.products, id), body, { brand_id: Number(body.brand_id) }))],
  ['patch', /^\/products\/(\d+)\/scent$/, (id, body) => { find(db.products, id).scent_profile = body; return { success: true }; }],
  ['delete', /^\/products\/(\d+)$/, id => drop('products', id)],
  ['get', /^\/brands$/, () => [...db.brands].sort((a, b) => a.name.localeCompare(b.name)).map(b => ({ ...b, productCount: db.products.filter(p => p.brand_id === b.id).length }))],
  ['post', /^\/brands$/, body => { const b = { ...body, id: nextId++ }; db.brands.push(b); return b; }],
  ['put', /^\/brands\/(\d+)$/, (id, body) => Object.assign(find(db.brands, id), body)],
  ['delete', /^\/brands\/(\d+)$/, id => drop('brands', id)],
  ['get', /^\/orders$/, () => db.orders],
  ['get', /^\/orders\/track\/(.+)$/, id => db.orders.find(o => o.id === decodeURIComponent(id)) || fail(404, 'Order not found. Please check your order ID.')],
  ['post', /^\/orders$/, body => {
    for (const i of body.items) { const p = find(db.products, i.id); if (p.stock < i.qty) fail(409, `Sorry, only ${p.stock} unit(s) of "${i.name}" are available.`); }
    for (const i of body.items) find(db.products, i.id).stock -= i.qty;
    const o = { ...body, id: `AUR-${Date.now().toString().slice(-8)}`, status: 'Confirmed', created: today() };
    db.orders.unshift(o); return { id: o.id, status: o.status };
  }],
  ['put', /^\/orders\/(.+)\/status$/, (id, body) => { find(db.orders, id).status = body.status; return { success: true }; }],
  ['get', /^\/messages$/, () => db.messages],
  ['post', /^\/messages$/, body => { const m = { ...body, id: nextId++, is_read: 0, created: today() }; db.messages.unshift(m); return { id: m.id }; }],
  ['put', /^\/messages\/read-all$/, () => { db.messages.forEach(m => { m.is_read = 1; }); return { success: true }; }],
  ['put', /^\/messages\/(\d+)\/read$/, id => { find(db.messages, id).is_read = 1; return { success: true }; }],
  ['delete', /^\/messages\/(\d+)$/, id => drop('messages', id)],
  ['get', /^\/reviews\/product\/(\d+)$/, id => summary(db.reviews.filter(r => String(r.product_id) === id && r.is_approved))],
  ['post', /^\/reviews$/, body => review(db.reviews, body)],
  ['get', /^\/site-reviews$/, () => summary(db.site.filter(r => r.is_approved))],
  ['get', /^\/site-reviews\/all$/, () => db.site],
  ['post', /^\/site-reviews$/, body => review(db.site, body)],
  ['patch', /^\/site-reviews\/(\d+)\/approve$/, (id, body) => { find(db.site, id).is_approved = body.is_approved ? 1 : 0; return { success: true }; }],
  ['delete', /^\/site-reviews\/(\d+)$/, id => drop('site', id)],
  ['get', /^\/users$/, () => db.users],
  ['delete', /^\/users\/(\d+)$/, id => drop('users', id)],
  ['get', /^\/settings$/, () => db.settings],
  ['put', /^\/settings$/, body => { Object.assign(db.settings, body); return { success: true }; }],
  ['post', /^\/auth\/login$/, body => {
    const user = db.users.find(u => u.email === body.email) || fail(401, 'No such account in this preview. Create one first.');
    return { token: 'demo', user };
  }],
  ['post', /^\/auth\/register$/, body => {
    if (db.users.some(u => u.email === body.email)) fail(409, 'Email already registered');
    const user = { id: nextId++, name: body.name, email: body.email, role: 'user', joined: today() };
    db.users.push(user); return { token: 'demo', user };
  }],
  ['post', /^\/ai\/ask$/, () => fail(503, 'The assistant needs the real server.')],
];

export function install() {
  api.defaults.adapter = async config => {
    const reply = (status, data) => ({ status, statusText: '', data: JSON.parse(JSON.stringify(data)), headers: {}, config });
    const body = config.data ? JSON.parse(config.data) : undefined;
    for (const [method, pattern, run] of ROUTES) {
      const m = config.method === method && config.url.match(pattern);
      if (!m) continue;
      try { return reply(200, run(...m.slice(1), ...(body ? [body] : []))); }
      catch (e) { if (!e.status) throw e; throw Object.assign(new Error(e.data.error), { response: reply(e.status, e.data) }); }
    }
    throw Object.assign(new Error('No demo answer'), { response: reply(404, { error: `Not part of the preview: ${config.url}` }) });
  };
}
