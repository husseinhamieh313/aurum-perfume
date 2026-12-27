const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { SECRET } = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const joined = new Date().toISOString().split('T')[0];
    const [result] = await db.query(
      'INSERT INTO users (name, email, password, role, joined) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, 'user', joined]
    );
    const token = jwt.sign({ id: result.insertId, name, email, role: 'user' }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: result.insertId, name, email, role: 'user' } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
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
