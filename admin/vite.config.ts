import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const backend = process.env.VITE_PROXY_TARGET || 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 900 },
  server: {
    host: '127.0.0.1', port: 5450, strictPort: true,
    proxy: { '/api': { target: backend, changeOrigin: true }, '/healthz': { target: backend, changeOrigin: true }, '/uploads': { target: backend, changeOrigin: true } },
  },
  preview: { host: '127.0.0.1', port: 5450, strictPort: true },
});
