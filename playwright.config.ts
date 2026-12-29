import { defineConfig } from '@playwright/test'

// built anew for every run, on a port of its own, so that files of an older build are never the ones tested
const site = 'http://localhost:8788'

/** Lets Firefox draw with WebGL on a machine without a screen, such as a server. */
export const withoutScreen = {
  firefoxUserPrefs: { 'webgl.force-enabled': true },
  env: { ...process.env, MOZ_WEBGL_FORCE_EGL: '1' },
}

// only the name of the file: the folder this project is in may be called anything
const inEveryBrowser = /(loading|fallback)\.spec\.ts$/

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 120_000, // for a slow machine; every wait inside a test has a short limit of its own
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: site, viewport: { width: 1366, height: 768 }, timezoneId: 'UTC' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // when a picture is fetched and what stands in for it differs from browser to browser
    {
      name: 'firefox',
      use: { browserName: 'firefox', launchOptions: withoutScreen },
      testMatch: inEveryBrowser,
    },
    { name: 'webkit', use: { browserName: 'webkit' }, testMatch: inEveryBrowser },
  ],
  webServer: { command: 'npm run build && npm run preview -- --port 8788', url: site },
})
