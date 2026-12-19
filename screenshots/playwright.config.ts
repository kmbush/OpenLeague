// Runs pages.capture.ts against the production build, always on sample data.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'pages.capture.ts',
  outputDir: '../test-results',
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: 'http://localhost:4173',
    // Chromium turns subpixel text smoothing on and off between runs, which
    // shows unchanged pages as changed.
    launchOptions: { args: ['--disable-lcd-text'] },
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    // CI points this at the base branch's checkout to capture the "before".
    cwd: process.env.APP_DIR ?? '..',
    // Wins over a local .env, so real league data is never built here.
    env: { VITE_USE_REAL_DATA: 'false' },
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
