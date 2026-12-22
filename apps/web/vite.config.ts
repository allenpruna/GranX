import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '^/api/(?!faqs|products|cart|orders|account|support|auth|admin|health)': {
        target: 'http://localhost:8787',
        changeOrigin: true,
        ws: false,
      },
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
        ws: false,
        cookieDomainRewrite: { '': 'localhost' },
        headers: { 'Access-Control-Allow-Origin': 'http://localhost:5173' },
      },
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
  },
});
