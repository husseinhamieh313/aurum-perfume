const { timingSafeEqual } = require('crypto');
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { SECRET } = require('../middleware/auth');
const { SETUP_CODE } = require('../settings');

const isSetupCode = code => SETUP_CODE && typeof code === 'string' && code.length === SETUP_CODE.length && timingSafeEqual(Buffer.from(code), Buffer.from(SETUP_CODE));

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, setup } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    let role = 'user';
    if (setup) { // the owner's link from the build log
      const [admins] = await db.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
      if (admins.length || !isSetupCode(setup)) return res.status(403).json({ error: 'This link no longer works, because the shop already has an admin or the link is not complete.' });
      if (password.length < 12) return res.status(400).json({ error: 'Use at least 12 characters for the admin password.' });
      role = 'admin';
    }
    const [existing] = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const joined = new Date().toISOString().split('T')[0];
    const [[made]] = await db.query(
      'INSERT INTO users (name, email, password, role, joined) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [name, email, hash, role, joined]
    );
    const token = jwt.sign({ id: made.id, name, email, role }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: made.id, name, email, role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const user = rows[0];
    // Support plain-text password for demo admin, bcrypt for real users
    let valid = false;
    const hashed = /^\$2[aby]\$/.test(user.password);
    if (!hashed && user.password === password) {
      valid = true; // legacy plain-text (admin seed): store it hashed from now on
      await db.query('UPDATE users SET password = ? WHERE id = ?', [await bcrypt.hash(password, 10), user.id]);
    } else if (hashed) {
      valid = await bcrypt.compare(password || '', user.password);
    }
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
