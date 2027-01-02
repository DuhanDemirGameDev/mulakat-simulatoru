import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'visual-demo-local-connections',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (/^\/gorsel-demo\/*$/i.test(request.url?.split('?', 1)[0] ?? '')) {
          // Block SDK usage logging while allowing the local model and WASM requests.
          response.setHeader('Content-Security-Policy', "connect-src 'self'")
        }
        next()
      })
    },
  }],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  server: {
    port: 5173,
    strictPort: true,
    // Tarayıcı tek kökenle konuşur; ayrıca CORS ayarı gerekmez.
    proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
})
