import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le frontend tourne sur http://localhost:5173.
// Toute requête /api est transmise à l'API Laravel (port 8000) : pas de problème de CORS.
// 127.0.0.1 (et non "localhost") évite un conflit IPv4/IPv6 sous Windows.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
