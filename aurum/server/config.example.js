// ── AURUM Server Configuration ──────────────────────────────
// 1. Copy this file and rename it to config.js
// 2. Fill in your real values
// 3. NEVER commit config.js to GitHub — it's in .gitignore

module.exports = {
  // Database. Copy these from the "Connect" window of your cluster on tidbcloud.com
  DB_HOST: '',         // e.g. 'gateway01.us-east-1.prod.aws.tidbcloud.com'
  DB_PORT: 4000,
  DB_USER: '',         // e.g. 'abc123.root'
  DB_PASS: '',
  DB_NAME: 'aurum_db',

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