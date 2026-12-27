/* Brings the shop's data from a phpMyAdmin export into the database named in config.js, or in DATABASE_URL.
     npm run move-data -- "C:\Users\you\Downloads\aurum_db.sql"
   To start with the shop's first 21 perfumes instead, name database/perfumes.sql as the file.
   Add --replace to empty the new database first and start again. */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { DATABASE_URL } = require('../settings');
const { readExport } = require('./sql-export');

const TABLES = ['brands', 'users', 'products', 'orders', 'messages', 'settings', 'reviews', 'site_reviews']; // brands before products
const PHOTO = /^data:image\/[\w.+-]+;base64,/i;
const OWN_PHOTO = /^images\/[^/\\]+\.jpeg$/; // named in database/perfumes.sql
const PHOTO_LIMIT = 800_000; // the same limit the admin's upload keeps to, in client/src/lib/photo.js

async function shrink(photo) {
  if (!PHOTO.test(photo) || photo.length <= PHOTO_LIMIT) return photo;
  const sharp = require('sharp'); // only on your own computer; Vercel does not install it
  const original = Buffer.from(photo.slice(photo.indexOf(',') + 1), 'base64');
  for (const size of [1600, 1200, 900, 600]) {
    const small = await sharp(original).rotate().resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
    const url = 'data:image/webp;base64,' + small.toString('base64');
    if (url.length <= PHOTO_LIMIT) return url;
  }
  throw new Error('a photo is too large, even after shrinking it');
}

async function prepare(table, row, brandIds, notes) {
  for (const k of Object.keys(row)) if (/^0000-00-00/.test(row[k] ?? '')) row[k] = null;
  if (table === 'users' && !/^\$2[aby]\$/.test(row.password)) row.password = await bcrypt.hash(row.password || '', 10);
  if (table === 'products') {
    if (row.brand_id && !brandIds.has(row.brand_id)) row.brand_id = null;
    let images = [];
    try { images = JSON.parse(row.images || '[]') || []; } catch { notes.push(`The photos of "${row.name}" were damaged in the export and were left out.`); }
    row.images = JSON.stringify(await Promise.all(images.map(async p => {
      if (OWN_PHOTO.test(p)) return shrink('data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, '../../..', p), 'base64'));
      const small = await shrink(p);
      if (small !== p) notes.shrunk = (notes.shrunk || 0) + 1;
      return small;
    })));
  }
}

async function main() {
  const args = process.argv.slice(2);
  const replace = args.includes('--replace');
  const file = args.find(a => !a.startsWith('--'));
  if (!file) throw new Error('Say which export to read, such as: npm run move-data -- "C:\\Users\\you\\Downloads\\aurum_db.sql"');
  if (!DATABASE_URL) throw new Error('config.js has no DATABASE_URL yet.');

  const found = readExport(fs.readFileSync(path.resolve(process.env.INIT_CWD || '.', file), 'utf8'));
  if (!TABLES.some(t => found[t]?.length)) throw new Error('No shop data was found in that file. Export the aurum_db database from phpMyAdmin as SQL.');

  const db = await pool.getConnection();
  try {
    await db.query(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));

    if (!replace) {
      for (const t of TABLES.filter(t => t !== 'settings')) {
        const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM ${t}`);
        if (n) throw new Error(`The database already holds data (${n} in ${t}), so nothing was changed. To delete it and start again, add --replace.`);
      }
    }

    const notes = [];
    const brandIds = new Set((found.brands || []).map(b => b.id));
    // All or nothing: if anything fails, the new database is left as it was.
    await db.beginTransaction();
    for (const t of [...TABLES].reverse()) if (t !== 'settings' || found.settings) await db.query(`DELETE FROM ${t}`);
    for (const t of TABLES) {
      const rows = found[t] || [];
      if (!rows.length) continue;
      const [known] = await db.query('SELECT column_name AS c FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ?', [t]);
      const columns = Object.keys(rows[0]).filter(c => known.some(k => k.c === c));
      const unknown = Object.keys(rows[0]).filter(c => !columns.includes(c));
      if (unknown.length) notes.push(`Not moved from ${t}, because the shop does not use it: ${unknown.join(', ')}.`);
      for (let i = 0; i < rows.length;) {
        const batch = [];
        for (let size = 0; i < rows.length && batch.length < 100 && size < 1_000_000; i++) {
          await prepare(t, rows[i], brandIds, notes);
          const values = columns.map(c => rows[i][c] ?? null);
          size += values.reduce((s, v) => s + (v?.length || 0), 0);
          batch.push(values);
        }
        const row = `(${columns.map(() => '?').join(', ')})`;
        await db.query(`INSERT INTO ${t} (${columns.join(', ')}) VALUES ${batch.map(() => row).join(', ')}`, batch.flat());
      }
      const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM ${t}`);
      if (n !== rows.length) throw new Error(`${t}: ${rows.length} rows were read but ${n} arrived.`);
      // The ids came with the rows, so tell the table where to carry on counting.
      if (columns.includes('id') && t !== 'orders') await db.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), (SELECT MAX(id) FROM ${t}))`);
      console.log(`  ${t}: ${n}`);
    }
    await db.commit();

    const extra = Object.keys(found).filter(t => !TABLES.includes(t) && found[t].length);
    if (extra.length) notes.push(`Tables the shop does not use were left behind: ${extra.join(', ')}.`);
    if (notes.shrunk) notes.push(`${notes.shrunk} large photo(s) were made smaller so the site loads quickly.`);
    notes.forEach(n => console.log(n));
    console.log('All the data has been moved. Next, run "npm run admin" to set a strong admin password.');
  } catch (err) {
    await db.rollback().catch(() => {});
    throw err;
  } finally { db.release(); }
}

main().then(() => process.exit(0), err => { console.error(`Nothing was moved: ${err.message}`); process.exit(1); });
