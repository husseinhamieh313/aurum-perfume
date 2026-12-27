// ── AURUM Server Configuration ──────────────────────────────
// 1. Copy this file and rename it to config.js
// 2. Fill in your real values
// 3. NEVER commit config.js to GitHub — it's in .gitignore

module.exports = {
  // Database (XAMPP defaults)
  DB_HOST: 'localhost',
  DB_USER: 'root',
  DB_PASS: '',         // your MySQL password if set
  DB_NAME: 'aurum_db',

  // Only for a hosted database: its port, and 'true' if it asks for SSL
  // DB_PORT: 3306,
  // DB_SSL: 'true',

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