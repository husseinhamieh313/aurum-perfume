/* On Vercel the whole server runs as this one function, on the shop's own address, under /api.
   vercel.json sends every /api request here; Express still sees the original address and picks the route. */
import app from '../../server/index.js';

export default app;
