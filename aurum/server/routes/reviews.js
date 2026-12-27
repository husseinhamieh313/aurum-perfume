const router = require('express').Router();
router.param('id', require('../middleware/ids'));
router.param('productId', require('../middleware/ids'));
const db = require('../db');
const { adminMiddleware } = require('../middleware/auth');

// GET reviews for a product (public)
router.get('/product/:productId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, product_id, name, rating, title, body, created FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created DESC',
      [req.params.productId]
    );
    const count = rows.length;
    const avg = count ? rows.reduce((s, r) => s + Number(r.rating), 0) / count : 0;
    res.json({ reviews: rows, avg: parseFloat(avg.toFixed(1)), count });
  } catch (err) {
    console.error('[reviews GET product]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET all reviews (admin)
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, p.name as product_name
       FROM reviews r LEFT JOIN products p ON r.product_id = p.id
       ORDER BY r.created DESC`
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST new review (public)
router.post('/', async (req, res) => {
  try {
    const { product_id, user_id, name, email, rating, title, body } = req.body;
    if (!product_id || !name || !rating) return res.status(400).json({ error: 'product_id, name and rating are required' });
    const r = Number(rating);
    if (r < 1 || r > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
    if (email) {
      const [existing] = await db.query('SELECT id FROM reviews WHERE product_id = ? AND LOWER(email) = LOWER(?)', [product_id, email]);
      if (existing.length) return res.status(409).json({ error: 'You have already reviewed this product.' });
    }
    const [[made]] = await db.query(
      'INSERT INTO reviews (product_id, user_id, name, email, rating, title, body, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, 1) RETURNING id',
      [product_id, user_id || null, name, email || '', r, title || '', body || '']
    );
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [made.id]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE (admin)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try { await db.query('DELETE FROM reviews WHERE id = ?', [req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH approve/hide (admin)
router.patch('/:id/approve', adminMiddleware, async (req, res) => {
  try { await db.query('UPDATE reviews SET is_approved = ? WHERE id = ?', [req.body.is_approved ? 1 : 0, req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;