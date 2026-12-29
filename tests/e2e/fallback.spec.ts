import { expect, test, type Page } from '@playwright/test'
import { open, scene } from './site.ts'

/** The still picture is there once, and has arrived. */
const still = async (page: Page, id: string) => {
  const picture = page.locator(`#${id} img`)
  await expect(picture).toHaveCount(1)
  await picture.scrollIntoViewIfNeeded()
  await expect(picture).toBeVisible()
  await expect
    .poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0)
}

/** The page for visitors without scripts: every word, the still sloth, and no button that does nothing. */
const plain = async (page: Page) => {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText('Your trips on a map')).toBeVisible()
  await expect(page.getByRole('switch')).toBeHidden()
  await expect(page.getByRole('button')).toBeHidden()
}

test('when the scripts do not arrive the page is the one without scripts', async ({ page }) => {
  await page.route(/\.js$/, (route) => route.abort())
  await open(page)
  await still(page, 'hero')
  await still(page, 'trip')
  await plain(page)
})

test('when the style sheet does not arrive he does not move, and the page keeps its size', async ({
  page,
}) => {
  await page.route(/\.css$/, (route) => route.abort())
  await open(page)
  await still(page, 'hero')
  await still(page, 'trip')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.clock.runFor(1000)
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(20_000)
})

test('when one painting does not arrive, the still sloth stands in, in that scene alone', async ({
  page,
}) => {
  await page.route(/\/trip-(?!still)[^/]*\.webp$/, (route) => route.abort())
  await open(page)
  await scene(page, 'trip', 'flat')
  await still(page, 'trip')
  await expect((await scene(page, 'hero')).locator('img')).toHaveCount(0)
})

test('a script of somebody else may fail: he lives', async ({ page }) => {
  await page.route('https://extension.invalid/**', (route) => route.abort())
  await open(page)
  await page.evaluate(
    () =>
      new Promise((failed) => {
        const script = document.createElement('script')
        script.src = 'https://extension.invalid/helper.js'
        script.onerror = failed
        document.head.append(script)
      }),
  )
  await expect((await scene(page, 'hero')).locator('img')).toHaveCount(0)
})

test.describe('with scripts switched off', () => {
  test.use({ javaScriptEnabled: false })

  test('every word and the still sloth are there, below the words', async ({ page }) => {
    const arrived = page.waitForResponse(/hero-still/)
    await page.goto('/')
    expect((await arrived).ok()).toBe(true)
    await plain(page)
    const picture = await page.locator('#hero img').boundingBox()
    const button = await page.getByRole('link', { name: "See what's coming" }).boundingBox()
    // his hair begins 16 rows down in a picture of 688
    const hair = (picture?.y ?? 0) + ((picture?.height ?? 0) * 16) / 688
    expect(hair).toBeGreaterThanOrEqual((button?.y ?? 0) + (button?.height ?? 0))
  })
})
