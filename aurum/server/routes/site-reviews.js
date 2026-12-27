const router = require('express').Router();
router.param('id', require('../middleware/ids'));
const db = require('../db');
const { adminMiddleware } = require('../middleware/auth');

// GET approved (public)
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, rating, title, body, created FROM site_reviews WHERE is_approved = 1 ORDER BY created DESC');
    const count = rows.length;
    const avg = count ? rows.reduce((s, r) => s + Number(r.rating), 0) / count : 0;
    res.json({ reviews: rows, avg: parseFloat(avg.toFixed(1)), count });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET all (admin)
router.get('/all', adminMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM site_reviews ORDER BY created DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST (public)
router.post('/', async (req, res) => {
  try {
    const { user_id, name, email, rating, title, body } = req.body;
    if (!name || !rating || !body) return res.status(400).json({ error: 'Name, rating and review are required' });
    const r = Number(rating);
    if (r < 1 || r > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
    const [[made]] = await db.query(
      'INSERT INTO site_reviews (user_id, name, email, rating, title, body, is_approved) VALUES (?, ?, ?, ?, ?, ?, 1) RETURNING id',
      [user_id || null, name, email || '', r, title || '', body]
    );
    const [rows] = await db.query('SELECT * FROM site_reviews WHERE id = ?', [made.id]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH approve (admin)
router.patch('/:id/approve', adminMiddleware, async (req, res) => {
  try { await db.query('UPDATE site_reviews SET is_approved = ? WHERE id = ?', [req.body.is_approved ? 1 : 0, req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE (admin)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try { await db.query('DELETE FROM site_reviews WHERE id = ?', [req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;