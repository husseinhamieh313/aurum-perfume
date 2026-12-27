const mysql = require('mysql2/promise');
const { attachDatabasePool } = require('@vercel/functions');
const config = require('./settings');

const options = {
  host: config.DB_HOST,
  port: Number(config.DB_PORT),
  user: config.DB_USER,
  password: config.DB_PASS,
  database: config.DB_NAME,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: ['DATE'], // a day is a day, whatever the server's time zone
  ...(config.DB_SSL && { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
};

// Idle connections are closed after a few seconds, because TiDB drops them itself after a few minutes.
const pool = mysql.createPool({ ...options, waitForConnections: true, connectionLimit: 5, maxIdle: 1, idleTimeout: 5000 });
// On Vercel, keep the function awake just long enough for that. (Given mysql2's own pool, the helper would wait a minute.)
attachDatabasePool({ on: (event, fn) => pool.pool.on(event, fn), config: { idleTimeout: 5000 } });

module.exports = pool;
module.exports.options = options;
