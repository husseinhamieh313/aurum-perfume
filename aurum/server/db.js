const mysql = require('mysql2/promise');
const config = require('./settings');

const pool = mysql.createPool({
  host: config.DB_HOST,
  port: Number(config.DB_PORT),
  user: config.DB_USER,
  password: config.DB_PASS,
  database: config.DB_NAME,
  ...(config.DB_SSL && { ssl: { rejectUnauthorized: true } }),
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;