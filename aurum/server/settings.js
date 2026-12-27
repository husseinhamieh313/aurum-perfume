/* One place for the server's settings. On your computer they come from config.js.
   On a host, where config.js is not uploaded, set the same names as environment variables; those win. */
const { createHmac } = require('crypto');

let file = {};
try { file = require('./config'); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }

const defaults = {
  DB_HOST: 'localhost', DB_PORT: 3306, DB_USER: 'root', DB_PASS: '', DB_NAME: 'aurum_db', DB_SSL: '',
  PORT: 5555, JWT_SECRET: '', GROQ_API_KEY: '', SHOP_URL: '',
};
const settings = { ...defaults, ...file };
for (const key of Object.keys(defaults)) if (process.env[key]) settings[key] = process.env[key];

// TiDB's Vercel integration adds its own settings to the project, under these names or as one address.
// The shop keeps its own database, whichever one was picked there.
const { TIDB_HOST, TIDB_PORT, TIDB_USER, TIDB_PASSWORD, DATABASE_URL } = process.env;
if (!process.env.DB_HOST && TIDB_HOST) {
  Object.assign(settings, { DB_HOST: TIDB_HOST, DB_PORT: TIDB_PORT || 4000, DB_USER: TIDB_USER, DB_PASS: TIDB_PASSWORD });
} else if (!process.env.DB_HOST && /^mysql:.*\.tidbcloud\.com/i.test(DATABASE_URL || '')) {
  const u = new URL(DATABASE_URL);
  Object.assign(settings, { DB_HOST: u.hostname, DB_PORT: u.port || 4000, DB_USER: decodeURIComponent(u.username), DB_PASS: decodeURIComponent(u.password) });
}
// TiDB Cloud refuses connections that are not encrypted.
const online = /\.tidbcloud\.com$/i.test(settings.DB_HOST);
if (online) settings.DB_SSL = 'true';

// TiDB makes a long random password, so secrets can be derived from it when none is set. Resetting it signs everyone out.
const derive = use => createHmac('sha256', settings.DB_PASS).update(`aurum ${use}`).digest('hex');
if (!settings.JWT_SECRET && online && settings.DB_PASS) settings.JWT_SECRET = derive('sign-in');
// Lets the shop's owner make the first admin account. Shown only in the build log, and useless once there is an admin.
settings.SETUP_CODE = online && settings.DB_PASS ? derive('first admin').slice(0, 32) : '';

if (!settings.JWT_SECRET) throw new Error('Set JWT_SECRET to a long random string, in config.js or as an environment variable.');
if (settings.JWT_SECRET === 'change_this_to_a_random_secret') console.warn('JWT_SECRET is still the example value. Change it before the shop goes online, or anyone can sign in as admin.');

module.exports = settings;
