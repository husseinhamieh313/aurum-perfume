const express = require('express');
const cors = require('cors');
const config = require('./settings');

const authRoutes      = require('./routes/auth');
const brandRoutes     = require('./routes/brands');
const productRoutes   = require('./routes/products');
const orderRoutes     = require('./routes/orders');
const messageRoutes   = require('./routes/messages');
const settingsRoutes  = require('./routes/settings');
const userRoutes      = require('./routes/users');
const reviewRoutes    = require('./routes/reviews');
const siteReviewRoutes= require('./routes/site-reviews');
const aiRoutes        = require('./routes/ai');

const app = express();

// The shop's own web addresses, comma separated, such as https://aurum-perfume.vercel.app
const shops = String(config.SHOP_URL).split(',').map(u => u.trim().replace(/\/$/, '')).filter(Boolean);
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(cors({
  origin: (origin, cb) => cb(null, !origin || local.test(origin) || shops.includes(origin)),
  credentials: true
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

app.use('/api/auth',         authRoutes);
app.use('/api/brands',       brandRoutes);
app.use('/api/products',     productRoutes);
app.use('/api/orders',       orderRoutes);
app.use('/api/messages',     messageRoutes);
app.use('/api/settings',     settingsRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/reviews',      reviewRoutes);
app.use('/api/site-reviews', siteReviewRoutes);
app.use('/api/ai',           aiRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', name: 'AURUM API' }));

// `node index.js` listens on a port. A host such as Vercel loads the app and does the listening itself.
if (require.main === module) {
  app.listen(config.PORT, () => console.log(`🟡 AURUM Server running on http://localhost:${config.PORT}`));
}

module.exports = app;
