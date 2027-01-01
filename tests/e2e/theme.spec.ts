import { expect, test, type Page } from '@playwright/test'
import { fetched, night, open, scene } from './site.ts'

const stored = (page: Page) => page.evaluate(() => localStorage.length)
const DARK = 'rgb(11, 35, 32)'

test('the choice survives a reload and reaches the other pages; back leaves nothing stored', async ({
  page,
}) => {
  await open(page, '/')
  await scene(page, 'hero')
  await night(page).click()
  await page.reload()
  await scene(page, 'hero')
  await expect(night(page)).toBeChecked()
  for (const address of ['/wandersloth/privacy/', '/nothing-here']) {
    await page.goto(address)
    await expect(page.locator('body')).toHaveCSS('background-color', DARK)
  }
  // what the address asks for counts more, for this one visit
  await page.goto('/?sky=day&scene=bay')
  await scene(page, 'hero')
  await expect(night(page)).not.toBeChecked()
  await page.goto('/')
  await scene(page, 'hero')
  await night(page).click()
  await expect(night(page)).not.toBeChecked()
  expect(await stored(page)).toBe(0)
})

test('the other pages are dark when the system is', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  for (const address of ['/wandersloth/privacy/', '/nothing-here']) {
    await page.goto(address)
    await expect(page.locator('body')).toHaveCSS('background-color', DARK)
  }
})

// it is light there from 06:03 to 15:55 UTC on this day
test.describe('in Zagreb on the last day of the year', () => {
  test.use({ timezoneId: 'Europe/Zagreb' })

  for (const [when, time, isNight, painting] of [
    ['at noon', '2026-12-31T11:00Z', false, 'bay-day.webp'],
    ['ten minutes after dusk', '2026-12-31T16:05Z', true, 'bay-night.webp'],
  ] as const) {
    test(`the page opens as it is outside, whatever the system says: ${when}`, async ({ page }) => {
      const files = fetched(page)
      await page.emulateMedia({ colorScheme: isNight ? 'light' : 'dark' })
      await open(page, '/', time)
      // before the scripts have started: the other painting is not asked for
      await expect(page.locator('html')).toHaveAttribute('data-place', '46,16')
      await scene(page, 'hero')
      await expect(night(page)).toBeChecked({ checked: isNight })
      expect(files).toContain(painting)
      if (isNight) {
        expect(files).not.toContain('bay-day.webp')
      }
    })
  }

  test('an open page becomes night when it gets dark', async ({ page }) => {
    await open(page, '/', '2026-12-31T15:45Z')
    await scene(page, 'hero')
    await expect(night(page)).not.toBeChecked()
    await page.clock.fastForward('20:00')
    await expect(night(page)).toBeChecked()
  })

  test('a choice holds until it next gets light or dark, and is forgotten then', async ({
    page,
  }) => {
    await open(page, '/', '2026-12-31T11:00Z')
    await scene(page, 'hero')
    await night(page).click()
    await page.clock.fastForward('04:30:00')
    await expect(night(page)).toBeChecked()
    expect(await stored(page)).toBe(2)
    // the next day at noon
    await page.clock.fastForward('19:30:00')
    await page.reload()
    await scene(page, 'hero')
    await expect(night(page)).not.toBeChecked()
    expect(await stored(page)).toBe(0)
  })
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
