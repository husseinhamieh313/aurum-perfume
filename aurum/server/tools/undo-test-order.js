/* One-off: removes a single checkout test order and puts its stock back. Taken out of the branch after it has run. */
const ORDER = 'AUR-88495288';
const db = require('../db');

db.query(
  `WITH gone AS (DELETE FROM orders WHERE id = ? AND email = 'test@example.com' RETURNING items)
   UPDATE products p SET stock = p.stock + i.qty FROM gone, jsonb_to_recordset(gone.items::jsonb) AS i(id int, qty int)
   WHERE p.id = i.id RETURNING p.id, p.name, p.stock`, [ORDER]
).then(([rows]) => console.log('Test order cleanup:', rows.length ? JSON.stringify(rows) : 'nothing matched, nothing changed'))
  .catch(err => console.warn('Test order cleanup failed:', err.code || err.message))
  .finally(() => process.exit(0));
