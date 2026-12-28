/* Sets the admin's password, or makes a first admin: npm run admin */
const readline = require('readline/promises');
const bcrypt = require('bcryptjs');
const db = require('../db');

async function main() {
  const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
  const lines = ask[Symbol.asyncIterator]();
  const question = async q => { process.stdout.write(q); return ((await lines.next()).value || '').trim(); };

  const [admins] = await db.query("SELECT email FROM users WHERE role = 'admin'");
  console.log(admins.length ? `Admins now: ${admins.map(a => a.email).join(', ')}` : 'There is no admin yet.');
  const email = await question('Admin email: ');
  if (!email.includes('@')) throw new Error('That is not an email address.');
  const password = await question('New password (12 characters or more, it shows as you type): ');
  if (password.length < 12) throw new Error('Use at least 12 characters.');

  const hash = await bcrypt.hash(password, 10);
  const [[user]] = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [email]);
  if (user) await db.query("UPDATE users SET password = ?, role = 'admin' WHERE id = ?", [hash, user.id]);
  else await db.query("INSERT INTO users (name, email, password, role, joined) VALUES ('Admin', ?, ?, 'admin', CURRENT_DATE)", [email, hash]);
  console.log(`${email} can now sign in at /admin with the new password.`);
}

main().then(() => process.exit(0), err => { console.error(`Nothing was changed: ${err.message}`); process.exit(1); });
