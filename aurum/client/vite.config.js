import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `--mode demo` runs the shop on sample data from src/demo, with no server or database.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'demo' ? './' : '/',
  server: { port: 3001, fs: { allow: ['../..'] } },
  build: {
    outDir: mode === 'demo' ? 'dist-demo' : 'dist',
    assetsInlineLimit: 0,
    rollupOptions: { output: { sanitizeFileName: n => n.replace(/[^\w.-]+/g, '-') } },
  },
}));
