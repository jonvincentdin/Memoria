import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const path = (name: string) => fileURLToPath(new URL(`./src/${name}`, import.meta.url))
  const proxy = { '/api': { target: env.BACKEND_URL || 'http://localhost:8080', changeOrigin: true }, '/actuator': { target: env.BACKEND_URL || 'http://localhost:8080', changeOrigin: true } }
  return {
    plugins: [react(), {
      // Lists every built file so the offline worker can cache lazily loaded routes too.
      name: 'memoria-offline-assets', apply: 'build',
      generateBundle(_options, bundle) { this.emitFile({ type: 'asset', fileName: 'offline-assets.json', source: JSON.stringify(Object.keys(bundle).map(file => '/' + file)) }) },
    }],
    resolve: { alias: [
      { find: 'next/navigation', replacement: path('compat/navigation.ts') },
      { find: 'next/link', replacement: path('compat/link.tsx') },
      { find: 'next/image', replacement: path('compat/image.tsx') },
      { find: 'next/dynamic', replacement: path('compat/dynamic.tsx') },
      { find: 'next/headers', replacement: path('compat/headers.ts') },
      { find: 'next-auth/react', replacement: path('compat/auth.tsx') },
      { find: '@prisma/client', replacement: path('compat/models.ts') },
      { find: '@', replacement: path('') },
    ] },
    define: { 'process.env.NODE_ENV': JSON.stringify(mode), 'process.env.NEXT_PUBLIC_APP_URL': JSON.stringify('') },
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, strictPort: true, proxy },
  }
})
