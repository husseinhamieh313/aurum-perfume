/* Fills in config.js from what you copy in TiDB's Connect window, then loads the shop. Started by "Connect TiDB.cmd".
   The password goes from the clipboard to config.js on this computer. It is never shown or sent anywhere else. */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const mysql = require('mysql2/promise');

const CONFIG = path.join(__dirname, '../config.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
const clipboard = () => {
  try { return execFileSync('powershell.exe', ['-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim(); }
  catch { return ''; }
};

/* Takes what it can from one copied text: a connection string, a list of settings, or a single value.
   `fresh` is false for text that was on the clipboard before this started, which could be anything. */
function absorb(found, text, fresh) {
  const url = text.match(/mysql:\/\/([^:@\s'"]+):([^@\s'"]*)@([\w.-]+\.tidbcloud\.com)/i);
  const host = text.match(/[\w.-]+\.tidbcloud\.com/i), user = text.match(/\b[A-Za-z0-9]+\.root\b/);
  if (host) found.host = host[0];
  if (user) found.user = user[0];
  const named = text.match(/(?:password|pass)["']?\s*[:=]\s*["']?([^\s"',;]+)/i) || text.match(/\s-p["']?([^\s"']+)/);
  const password = url ? decodeURIComponent(url[2])
    : named ? named[1]
    : fresh && !host && !user && /^\S{8,64}$/.test(text) ? text : '';
  if (password && !/^[<{*]|^your|password>?$/i.test(password)) found.pass = password;
  return found;
}

function save({ host, user, pass }) {
  let s = fs.readFileSync(CONFIG, 'utf8');
  for (const [key, value] of [['DB_HOST', host], ['DB_USER', user], ['DB_PASS', pass]]) {
    const line = new RegExp(`^(\\s*${key}:\\s*)(?:'[^'\\n]*'|"[^"\\n]*")`, 'm');
    if (!line.test(s)) throw new Error(`config.js has no ${key} line.`);
    s = s.replace(line, (_, start) => start + JSON.stringify(value));
  }
  fs.writeFileSync(CONFIG, s);
}

async function main() {
  console.log('\nIn TiDB, open your database and press Connect. Then press Generate Password (or Reset Password).');
  console.log('Copy the connection string, or copy the host, the username and the password one at a time.');
  console.log('Leave this window open. It notices each thing you copy.\n');

  const found = {};
  const seen = {};
  const show = () => {
    for (const [key, label] of [['host', 'Host'], ['user', 'Username'], ['pass', 'Password']]) {
      if (found[key] && !seen[key]) { seen[key] = true; console.log(`  Got the ${label.toLowerCase()}.`); }
    }
    const missing = [!found.host && 'host', !found.user && 'username', !found.pass && 'password'].filter(Boolean);
    if (missing.length && missing.length < 3) console.log(`  Still to copy: ${missing.join(', ')}.`);
  };

  let last = clipboard();
  absorb(found, last, false);
  show();
  for (;;) {
    while (!(found.host && found.user && found.pass)) {
      await wait(700);
      const now = clipboard();
      if (!now || now === last) continue;
      last = now;
      absorb(found, now, true);
      show();
    }
    console.log('\nConnecting to TiDB…');
    try {
      const db = await mysql.createConnection({ host: found.host, port: 4000, user: found.user, password: found.pass, connectTimeout: 20000, ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } });
      await db.end();
      break;
    } catch (err) {
      if (err.code !== 'ER_ACCESS_DENIED_ERROR') throw new Error(`TiDB could not be reached (${err.code || err.message}).`);
      console.log('TiDB did not accept that password. Press Reset Password in TiDB, then copy the new one.');
      delete found.pass; delete seen.pass;
    }
  }
  save(found);
  console.log('Connected, and the details are saved on this computer.\n\nLoading the perfumes…');

  const run = (...args) => spawnSync(process.execPath, args, { cwd: path.join(__dirname, '..'), stdio: 'inherit' }).status === 0;
  run('tools/move-data.js', 'database/perfumes.sql');
  console.log('\nNow choose how you sign in to the shop\'s admin.');
  while (!run('tools/set-admin.js')) console.log('Try again.\n');
  console.log('\nAll done. You can close this window.');
}

module.exports = { absorb };
if (require.main === module) main().catch(err => { console.error(`\nIt stopped: ${err.message}`); process.exit(1); });
