import { defineConfig } from '@playwright/test'

// built anew for every run, on a port of its own, so that files of an older build are never the ones tested
const site = 'http://localhost:8788'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: site, viewport: { width: 1366, height: 768 }, timezoneId: 'UTC' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // when a picture is fetched and what stands in for it differs from browser to browser
    {
      name: 'firefox',
      use: { browserName: 'firefox' },
      testMatch: /loading|fallback/,
    },
    { name: 'webkit', use: { browserName: 'webkit' }, testMatch: /loading|fallback/ },
  ],
  webServer: { command: 'npm run build && npm run preview -- --port 8788', url: site },
})
