import { expect, test, type Page } from '@playwright/test'
import { fetched, night, open, scene } from './site.ts'

const stored = (page: Page) => page.evaluate(() => localStorage.length)
const DARK = 'rgb(11, 35, 32)'

/** Changes the system between light and dark, and waits until the page has heard of it. */
const system = async (page: Page, colorScheme: 'light' | 'dark') => {
  const heard = page.evaluate(
    () =>
      new Promise((done) => {
        matchMedia('(prefers-color-scheme: dark)').addEventListener('change', done, { once: true })
      }),
  )
  await page.emulateMedia({ colorScheme })
  await heard
}

test('the choice survives a reload and reaches the other pages; back leaves nothing stored', async ({
  page,
}) => {
  await open(page, '/')
  await scene(page, 'hero')
  await night(page).click()
  await page.reload()
  await scene(page, 'hero')
  await expect(night(page)).toBeChecked()
  await system(page, 'dark')
  await system(page, 'light')
  await expect(night(page)).toBeChecked()
  for (const address of ['/wandersloth/privacy/', '/nothing-here']) {
    await page.goto(address)
    await expect(page.locator('body')).toHaveCSS('background-color', DARK)
  }
  // what the address asks for counts more, for this one visit
  await page.goto('/?sky=day')
  await scene(page, 'hero')
  await expect(night(page)).not.toBeChecked()
  await page.goto('/')
  await scene(page, 'hero')
  await night(page).click()
  await expect(night(page)).not.toBeChecked()
  expect(await stored(page)).toBe(0)
})

test('every page opens by night when the system is dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await open(page, '/')
  await scene(page, 'hero')
  await expect(night(page)).toBeChecked()
  for (const address of ['/wandersloth/privacy/', '/nothing-here']) {
    await page.goto(address)
    await expect(page.locator('body')).toHaveCSS('background-color', DARK)
  }
})

test('the page follows the system until something was chosen', async ({ page }) => {
  const files = fetched(page)
  await open(page, '/')
  await scene(page, 'hero')
  await system(page, 'dark')
  await expect(night(page)).toBeChecked()
  // at once, not with the next look at the sky: the clock stands still
  await expect.poll(() => files).toContain('night.webp')
  await system(page, 'light')
  await expect(night(page)).not.toBeChecked()

  await night(page).click()
  await system(page, 'dark')
  await system(page, 'light')
  await expect(night(page)).toBeChecked()
})

test('with storage switched off the switch works all the same', async ({ page }) => {
  const heard: string[] = []
  page.on('pageerror', (error) => heard.push(error.message))
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('switched off', 'SecurityError')
      },
    })
  })
  await open(page, '/')
  await scene(page, 'hero')
  await night(page).click()
  await expect(night(page)).toBeChecked()
  expect(heard).toEqual([])
})
