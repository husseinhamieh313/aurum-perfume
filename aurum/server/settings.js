/* One place for the server's settings. On your computer they come from config.js.
   On a host, where config.js is not uploaded, set the same names as environment variables; those win. */
const { createHmac } = require('crypto');

let file = {};
try { file = require('./config'); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }

const defaults = { DATABASE_URL: '', PORT: 5555, JWT_SECRET: '', GROQ_API_KEY: '', SHOP_URL: '' };
const settings = { ...defaults, ...file };
for (const key of Object.keys(defaults)) if (process.env[key]) settings[key] = process.env[key];
settings.DATABASE_URL ||= process.env.POSTGRES_URL || ''; // the other name Vercel's databases use

let password = '', online = false;
try {
  const u = new URL(settings.DATABASE_URL);
  password = decodeURIComponent(u.password);
  online = !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
} catch { /* not set yet */ }

// An online database has a long random password, so secrets can be derived from it when none is set. Resetting it signs everyone out.
const derive = use => createHmac('sha256', password).update(`aurum ${use}`).digest('hex');
if (!settings.JWT_SECRET && online && password) settings.JWT_SECRET = derive('sign-in');
// Lets the shop's owner make the first admin account. Shown only in the build log, and useless once there is an admin.
settings.SETUP_CODE = online && password ? derive('first admin').slice(0, 32) : '';

if (!settings.JWT_SECRET) throw new Error('Set JWT_SECRET to a long random string, in config.js or as an environment variable.');
if (settings.JWT_SECRET === 'change_this_to_a_random_secret') console.warn('JWT_SECRET is still the example value. Change it before the shop goes online, or anyone can sign in as admin.');

module.exports = settings;
