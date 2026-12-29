/* Gives the shop's first 21 perfumes the scent scores in database/perfumes.sql, once. A perfume whose scores
   someone has already set keeps them, and so does one that is no longer called what it was. */
const fs = require('fs');
const path = require('path');
const { readExport } = require('./sql-export');

const DONE = 'scent_scores_filled';
const untouched = raw => { try { return Object.values(JSON.parse(raw || '{}') || {}).every(v => Number(v) === 5); } catch { return false; } };

module.exports = async function fillScentScores(db) {
  const [done] = await db.query('SELECT 1 FROM settings WHERE setting_key = ?', [DONE]);
  if (done.length) return;
  const first = readExport(fs.readFileSync(path.join(__dirname, '../database/perfumes.sql'), 'utf8')).products;
  const [rows] = await db.query('SELECT id, name, scent_profile FROM products');
  let n = 0;
  for (const p of rows.filter(r => untouched(r.scent_profile))) {
    const scores = first.find(f => f.name === p.name)?.scent_profile;
    if (!scores) continue;
    // Asks again that nothing has changed, in case someone is saving at this moment.
    await db.query('UPDATE products SET scent_profile = ? WHERE id = ? AND scent_profile IS NOT DISTINCT FROM ?', [scores, p.id, p.scent_profile]);
    n++;
  }
  await db.query('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON CONFLICT DO NOTHING', [DONE, '1']);
  console.log(`Scent scores were filled in for ${n} perfume(s).`);
};
