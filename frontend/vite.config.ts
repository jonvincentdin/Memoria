import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

/**
 * Vite configuration for Memoria's React frontend.
 * - Uses @vitejs/plugin-react for JSX/TSX compilation and Fast Refresh.
 * - Proxies `/api` and `/actuator` requests to the Spring Boot backend (default http://localhost:8080)
 *   so browser cookies (JSESSIONID) and CSRF tokens work seamlessly on same-origin localhost:5173.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.BACKEND_URL || 'http://localhost:8080'

  const proxy = {
    '/api': { target: backendUrl, changeOrigin: true },
    '/actuator': { target: backendUrl, changeOrigin: true },
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy,
    },
  }
})
