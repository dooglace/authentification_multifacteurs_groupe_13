import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le front tourne sur http://localhost:5173.
// Toute requête commençant par /api est transmise au backend PHP (port 8000),
// ce qui évite les problèmes de CORS et de cookies en développement.
// On utilise 127.0.0.1 (et non "localhost") pour éviter un conflit IPv4/IPv6 avec Node.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
