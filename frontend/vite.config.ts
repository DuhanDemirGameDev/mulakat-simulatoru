import { cpSync, existsSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const publicDir = fileURLToPath(new URL('./public', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'production-public-assets',
    apply: 'build',
    writeBundle({ dir }) {
      if (dir && existsSync(publicDir)) {
        cpSync(publicDir, dir, {
          recursive: true,
          dereference: true,
          force: false,
          filter: (source) => relative(publicDir, source).toLowerCase() !== 'mediapipe',
        })
      }
    },
  }],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  build: { copyPublicDir: false },
  server: {
    port: 5173,
    strictPort: true,
    // A document may enter the demo through client-side navigation.
    headers: { 'Content-Security-Policy': "connect-src 'self'" },
    // Tarayıcı tek kökenle konuşur; ayrıca CORS ayarı gerekmez.
    proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
  },
  preview: { headers: {} },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
})
