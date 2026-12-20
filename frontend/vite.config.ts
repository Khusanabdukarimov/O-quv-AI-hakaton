import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev rejimida /api so'rovlari Go backendga yo'naltiriladi (VITE_API_PROXY, standart: http://localhost:8080)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': process.env.VITE_API_PROXY ?? 'http://localhost:8080',
      '/healthz': process.env.VITE_API_PROXY ?? 'http://localhost:8080',
      '/uploads': process.env.VITE_API_PROXY ?? 'http://localhost:8080',
    },
  },
})
