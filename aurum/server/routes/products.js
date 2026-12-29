const router = require('express').Router();
router.param('id', require('../middleware/ids'));
const { createHash } = require('crypto');
const db = require('../db');
const { adminMiddleware } = require('../middleware/auth');

const DEFAULT_PROFILE = { projection: 5, summer: 5, winter: 5, fall: 5, spring: 5, day: 5, night: 5 };

function parseProfile(raw) {
  try {
    if (!raw) return DEFAULT_PROFILE;
    const p = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return { ...DEFAULT_PROFILE, ...p };
  } catch { return DEFAULT_PROFILE; }
}

/* Uploaded photos are kept in the database as data URLs. Sent inside the product list they made every visit
   download all of them again, so the list carries short addresses instead and browsers keep each photo. */
const DATA_URL = /^data:(image\/(?:jpeg|jpg|png|webp|gif|avif));base64,/i;
const OWN_URL = /\/products\/(\d+)\/images\/([0-9a-f]{12})$/;
const tag = s => createHash('sha1').update(s).digest('hex').slice(0, 12);

function parseImages(raw) {
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw || '[]') || []; } catch { return []; }
}
const present = p => ({
  ...p,
  images: parseImages(p.images).map(s => (DATA_URL.test(s) ? `/products/${p.id}/images/${tag(s)}` : s)),
  scent_profile: parseProfile(p.scent_profile),
});

/* The admin form sends those addresses back for photos it did not change. Put the stored photo in their place. */
async function restoreImages(images) {
  const out = [];
  for (const s of images || []) {
    const own = typeof s === 'string' && s.match(OWN_URL);
    if (!own) { out.push(s); continue; }
    const [rows] = await db.query('SELECT images FROM products WHERE id = ?', [own[1]]);
    const kept = parseImages(rows[0]?.images).find(x => tag(x) === own[2]);
    if (!kept) throw new Error('A photo could not be found. Reload the page and try again.');
    out.push(kept);
  }
  return out;
}

router.get('/:id/images/:tag', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT images FROM products WHERE id = ?', [req.params.id]);
    const photo = parseImages(rows[0]?.images).find(s => DATA_URL.test(s) && tag(s) === req.params.tag);
    if (!photo) return res.status(404).json({ error: 'Photo not found' });
    res.set({ 'Content-Type': photo.match(DATA_URL)[1].toLowerCase(), 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.end(Buffer.from(photo.slice(photo.indexOf(',') + 1), 'base64'));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', async (req, res) => {
  try {
    const { category, brand_id, search } = req.query;
    let q = 'SELECT p.*, b.name as brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.id WHERE 1=1';
    const params = [];
    if (category) { q += ' AND p.category = ?'; params.push(category); }
    if (brand_id) { q += ' AND p.brand_id = ?'; params.push(brand_id); }
    if (search) { q += ' AND (p.name ILIKE ? OR p.description ILIKE ? OR p.notes ILIKE ?)'; const s = `%${search}%`; params.push(s, s, s); }
    q += ' ORDER BY p.created DESC, p.id';
    const [rows] = await db.query(q, params);
    res.json(rows.map(present));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT p.*, b.name as brand_name, b.country as brand_country FROM products p LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(present(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', adminMiddleware, async (req, res) => {
  try {
    const { brand_id, name, category, price_tester, price_50, price_100, stock, description, notes, images, detail_blocks, scent_profile } = req.body;
    const created = new Date().toISOString().split('T')[0];
    const [[made]] = await db.query(
      'INSERT INTO products (brand_id, name, category, price_tester, price_50, price_100, stock, description, notes, images, detail_blocks, scent_profile, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
      [brand_id || null, name, category || 'men', price_tester || 0, price_50 || 0, price_100 || 0, stock || 0,
       description || '', notes || '',
       JSON.stringify(await restoreImages(images)), JSON.stringify(detail_blocks || []),
       JSON.stringify(scent_profile || DEFAULT_PROFILE), created]
    );
    const [rows] = await db.query('SELECT p.*, b.name as brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ?', [made.id]);
    res.status(201).json(present(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { brand_id, name, category, price_tester, price_50, price_100, stock, description, notes, images, detail_blocks, scent_profile } = req.body;
    await db.query(
      'UPDATE products SET brand_id=?, name=?, category=?, price_tester=?, price_50=?, price_100=?, stock=?, description=?, notes=?, images=?, detail_blocks=?, scent_profile=? WHERE id=?',
      [brand_id || null, name, category, price_tester || 0, price_50 || 0, price_100 || 0, stock || 0,
       description || '', notes || '',
       JSON.stringify(await restoreImages(images)), JSON.stringify(detail_blocks || []),
       JSON.stringify(scent_profile || DEFAULT_PROFILE), req.params.id]
    );
    const [rows] = await db.query('SELECT p.*, b.name as brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ?', [req.params.id]);
    res.json(present(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Only the scent scores, so that saving them cannot disturb the stock or the photos
router.patch('/:id/scent', adminMiddleware, async (req, res) => {
  try {
    const scores = {};
    for (const key of Object.keys(DEFAULT_PROFILE)) {
      const v = req.body?.[key];
      if (!Number.isInteger(v) || v < 0 || v > 10) return res.status(400).json({ error: 'Each scent score must be a whole number from 0 to 10.' });
      scores[key] = v;
    }
    const [rows] = await db.query('UPDATE products SET scent_profile = ? WHERE id = ? RETURNING id', [JSON.stringify(scores), req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;