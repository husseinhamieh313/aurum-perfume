/* One place for the server's settings. On your computer they come from config.js.
   On a host, where config.js is not uploaded, set the same names as environment variables; those win. */
let file = {};
try { file = require('./config'); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }

const defaults = {
  DB_HOST: 'localhost', DB_PORT: 3306, DB_USER: 'root', DB_PASS: '', DB_NAME: 'aurum_db', DB_SSL: '',
  PORT: 5555, JWT_SECRET: '', GROQ_API_KEY: '', SHOP_URL: '',
};
const settings = { ...defaults, ...file };
for (const key of Object.keys(defaults)) if (process.env[key]) settings[key] = process.env[key];

if (!settings.JWT_SECRET) throw new Error('Set JWT_SECRET to a long random string, in config.js or as an environment variable.');
if (settings.JWT_SECRET === 'change_this_to_a_random_secret') console.warn('JWT_SECRET is still the example value. Change it before the shop goes online, or anyone can sign in as admin.');

module.exports = settings;
