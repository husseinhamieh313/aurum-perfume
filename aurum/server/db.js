const { Pool, types } = require('pg');
const { attachDatabasePool } = require('@vercel/functions');
const config = require('./settings');

types.setTypeParser(types.builtins.INT8, Number); // COUNT(*)
types.setTypeParser(types.builtins.DATE, day => day); // a day is a day, whatever the server's time zone

const pool = new Pool({ connectionString: config.DATABASE_URL, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 20000 });
pool.on('error', err => console.error('An idle database connection was lost:', err.message)); // unheard, this would stop the server
attachDatabasePool(pool); // on Vercel, closes idle connections before the function is put to sleep

/* The routes write ? for each value and read back [rows]. Postgres wants $1, $2… */
const run = client => async (sql, values) => {
  let n = 0;
  const { rows } = values ? await client.query(sql.replace(/\?/g, () => `$${++n}`), values) : await client.query(sql);
  return [rows];
};

module.exports = {
  query: run(pool),
  async getConnection() {
    const client = await pool.connect();
    return {
      query: run(client),
      beginTransaction: () => client.query('BEGIN'),
      commit: () => client.query('COMMIT'),
      rollback: () => client.query('ROLLBACK'),
      release: () => client.release(),
    };
  },
};
