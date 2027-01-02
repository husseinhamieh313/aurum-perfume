const { randomInt } = require('crypto');
const router = require('express').Router();
const db = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// The shop decides the price, never the browser. Keep in step with client/src/lib/product.js.
const PRICE_OF = { tester: 'price_tester', ml50: 'price_50', ml100: 'price_100' };
const FREE_FROM = 100, SHIPPING = 15;

// GET all orders (admin)
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM orders ORDER BY created DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET single order by ID — public for order tracking
router.get('/track/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, customer, status, total, payment, address, created, items FROM orders WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST place order: only for people with an account
router.post('/', authMiddleware, async (req, res) => {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const { customer, email, items, total, payment, address } = req.body;
    if (!items || !items.length) { await conn.rollback(); return res.status(400).json({ error: 'Cart is empty' }); }

    const bought = [];
    let subtotal = 0;
    for (const item of items) {
      const [rows] = await conn.query('SELECT p.id, p.name, p.stock, p.price_tester, p.price_50, p.price_100, b.name AS brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ? FOR UPDATE OF p', [item.id]);
      if (!rows.length) { await conn.rollback(); return res.status(404).json({ error: `Product #${item.id} not found` }); }
      const currentStock = rows[0].stock;
      const needed = Number(item.qty ?? 1);
      const price = Number(rows[0][PRICE_OF[item.sizeKey]]);
      if (!Number.isInteger(needed) || needed < 1 || !(price > 0)) { await conn.rollback(); return res.status(400).json({ error: `"${rows[0].name}" cannot be ordered like that. Remove it from your bag and add it again.` }); }
      if (currentStock < needed) { await conn.rollback(); return res.status(409).json({ error: `Sorry, only ${currentStock} unit(s) of "${rows[0].name}" are available.` }); }
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [needed, item.id]);
      subtotal += price * needed;
      bought.push({ key: `${rows[0].id}-${item.sizeKey}`, id: rows[0].id, name: rows[0].name, brand_name: rows[0].brand_name, sizeKey: item.sizeKey, sizeLabel: item.sizeLabel, price, qty: needed });
    }
    const due = subtotal + (subtotal > FREE_FROM ? 0 : SHIPPING);
    if (Math.abs(due - Number(total)) > 0.005) {
      await conn.rollback();
      return res.status(409).json({ code: 'PRICE_CHANGED', error: 'A price changed while you were shopping. Your bag is up to date now. Check the total and place the order again.' });
    }

    const id = 'AUR-' + randomInt(10000000, 100000000);
    const created = new Date().toISOString().split('T')[0];
    await conn.query(
      'INSERT INTO orders (id, customer, email, items, total, payment, status, address, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, customer, email, JSON.stringify(bought), due, payment, 'Confirmed', address, created]
    );
    await conn.commit();
    res.status(201).json({ id, status: 'Confirmed' });
  } catch (err) {
    await conn?.rollback().catch(() => {}); // the connection itself may be what failed
    res.status(500).json({ error: err.message });
  } finally { conn?.release(); }
});

// PUT update order status (admin)
router.put('/:id/status', adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;