import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // '' prefix: read all keys from .env here (config only). Only VITE_* keys ever reach browser code.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // Forward API calls to ASP.NET Core so the app never hard-codes the backend URL.
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'https://localhost:7001', changeOrigin: true, secure: false },
      },
    },
  }
})
