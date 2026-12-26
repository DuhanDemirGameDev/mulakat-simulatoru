import { defineConfig, devices } from '@playwright/test'

// Ayrı portlar: açık olan geliştirme sunucularına dokunmaz.
const API = 'http://127.0.0.1:8100'
const WEB = 'http://localhost:5174'

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: WEB, locale: 'tr-TR', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'uv run uvicorn app.main:app --port 8100',
      cwd: '../backend',
      url: `${API}/api/v1/health`,
      env: { APP_ENV: 'test', TEST_MODE: 'true' },
      timeout: 60_000,
    },
    {
      command: 'pnpm exec vite --port 5174',
      url: WEB,
      env: { API_URL: API },
      timeout: 60_000,
    },
  ],
})
