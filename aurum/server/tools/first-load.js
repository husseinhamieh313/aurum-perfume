/* Runs before each build on Vercel. An empty database gets the tables and the first perfumes; one that holds
   anything is left alone. A problem here is reported but never stops the site from being published. */
const path = require('path');
const { spawnSync } = require('child_process');

async function main() {
  let settings;
  try { settings = require('../settings'); } catch { /* no settings at all */ }
  if (!settings?.DATABASE_URL) return console.log('No online database is connected, so there is nothing to load.');

  const db = require('../db');
  let empty = false, admins = [];
  try {
    const [[{ n }]] = await db.query('SELECT (SELECT COUNT(*) FROM products) + (SELECT COUNT(*) FROM brands) + (SELECT COUNT(*) FROM users) + (SELECT COUNT(*) FROM orders) AS n');
    empty = !n;
    [admins] = await db.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  } catch (err) {
    if (err.code !== '42P01') throw err;
    empty = true; // the tables are not there yet
  }
  if (empty) {
    console.log('The database is empty. Loading the first perfumes…');
    const { status } = spawnSync(process.execPath, ['tools/move-data.js', 'database/perfumes.sql'], { cwd: path.join(__dirname, '..'), stdio: 'inherit', env: { ...process.env, INIT_CWD: '' } });
    if (status) return console.warn('The perfumes were not loaded.');
  } else console.log('The database already holds the shop.');
  // Previews share the shop's database, so only the live site's build changes anything in it.
  if (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production') await require('./scent-scores')(db);
  if (!admins.length) {
    const site = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
    console.log(`There is no admin yet. The owner makes it here: https://${site}/register?setup=${settings.SETUP_CODE}`);
  }
}

main().catch(err => console.warn(`The database could not be checked: ${err.code || err.message}`)).finally(() => process.exit(0));
