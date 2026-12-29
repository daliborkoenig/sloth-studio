import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import { withoutScreen } from './playwright.config.ts'
import site from './vite.config.ts'

// Not in vite.config.ts: what drives the browsers would load with every start of the site.
const root = import.meta.dirname
const inBrowser = 'tests/**/*.browser.test.tsx'

export default defineConfig({
  ...site,
  cacheDir: `${root}/node_modules/.vite`, // else it lands in src/
  test: {
    projects: [
      {
        extends: true,
        test: { name: 'unit', root, include: ['tests/**/*.test.{ts,tsx}'], exclude: [inBrowser] },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          root,
          include: [inBrowser],
          fileParallelism: false, // browsers that run side by side slow each other down
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ launchOptions: withoutScreen }),
            viewport: { width: 1366, height: 768 },
            screenshotFailures: false,
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
})
