// ── AURUM Server Configuration ──────────────────────────────
// 1. Copy this file and rename it to config.js
// 2. Fill in your real values
// 3. NEVER commit config.js to GitHub — it's in .gitignore

module.exports = {
  // The address of the Postgres database. For the online one, copy DATABASE_URL from
  // the Vercel project: Settings, then Environment Variables.
  DATABASE_URL: '',    // e.g. 'postgresql://user:password@host/dbname?sslmode=require'

  // The shop's web address once it is online. Browsers are refused from any other address.
  SHOP_URL: '',        // e.g. 'https://aurum-perfume.vercel.app'

  // Server port
  PORT: 5555,

  // JWT secret — change this to any random string in production
  JWT_SECRET: 'change_this_to_a_random_secret',

  // Groq API key for the AI Assistant (FREE)
  // Get your free key at: https://console.groq.com → API Keys
  GROQ_API_KEY: '',
};