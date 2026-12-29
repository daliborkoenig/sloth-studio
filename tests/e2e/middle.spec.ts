import { expect, test, type Page } from '@playwright/test'
import { contrast, luminance } from '../contrast.ts'
import { differ, him, NOON, open, read, scene, withCard } from './site.ts'

const SIZES = [
  [320, 568],
  [390, 844],
  [820, 1180],
  [1366, 600],
  [1366, 768],
  [3440, 1440],
] as const

/** Makes the window one size after the other and looks at the first scene in each. */
const inEverySize = async (page: Page, look: (width: number, height: number) => Promise<void>) => {
  for (const [width, height] of SIZES) {
    await test.step(`${String(width)} x ${String(height)}`, async () => {
      await page.setViewportSize({ width, height })
      const canvas = (await scene(page, 'hero')).locator('canvas')
      await expect.poll(() => canvas.evaluate((c) => c.clientWidth <= innerWidth)).toBe(true)
      // a scrollbar takes some of the width
      await look(await page.evaluate(() => document.documentElement.clientWidth), height)
    })
  }
}

/** The rectangles the title, the text and the button really fill, on whole dots, and their colour. */
const words = (page: Page) =>
  page
    .getByRole('heading', { level: 1 })
    .or(page.getByText('nobody is rushing it'))
    .or(page.getByRole('link', { name: "See what's coming" }))
    .evaluateAll((all) =>
      all.map((e) => {
        const range = document.createRange()
        range.selectNodeContents(e)
        const b = e.matches('a') ? e.getBoundingClientRect() : range.getBoundingClientRect()
        const [x, y] = [Math.floor(b.x), Math.floor(b.y)]
        const clip = { x, y, width: Math.ceil(b.right) - x, height: Math.ceil(b.bottom) - y }
        const colour = (getComputedStyle(e).color.match(/\d+/g) ?? []).map(Number)
        return { clip, colour }
      }),
    )

const NOBODY = '#hero, #hero * { visibility: hidden !important }'

test('he is in the middle and whole, and his branch leaves on both sides', async ({ page }) => {
  await open(page)
  await inEverySize(page, async (width, height) => {
    const { left, right, middle } = (await him(page)) ?? { left: 0, right: 0, middle: 0 }
    expect(Math.abs(middle - width / 2)).toBeLessThan(width * 0.02)
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThan(width)
    // down to his claws, where the window is too low for all of him
    const end = await page.locator('#hero').evaluate((e) => {
      e.scrollIntoView({ block: 'end', behavior: 'instant' })
      return e.getBoundingClientRect().bottom
    })
    expect((await him(page))?.bottom).toBeLessThan(end - 4)
    await scene(page, 'hero')
    for (const x of [0, width - 2]) {
      const clip = { x, y: 0, width: 2, height }
      const [edge, bare] = [
        await page.screenshot({ clip }),
        await page.screenshot({ clip, style: NOBODY }),
      ]
      expect(await differ(page, edge, bare)).toBeGreaterThan(40)
    }
  })
})

for (const pose of ['bent', 'left']) {
  test(`no word touches him when he is ${pose}`, async ({ page }) => {
    await withCard(page)
    await open(page, `/?sky=day&pose=${pose}`)
    await page.waitForLoadState('networkidle')
    await inEverySize(page, async () => {
      const all = await words(page)
      expect(all).toHaveLength(3)
      for (const { clip } of all) {
        const [here, bare] = [
          await page.screenshot({ clip }),
          await page.screenshot({ clip, style: NOBODY }),
        ]
        expect(await differ(page, here, bare)).toBe(0)
      }
    })
  })
}

for (const [when, sky, time] of [
  ['in the morning', 'day', '2026-06-21T07:30Z'],
  ['at noon', 'day', NOON],
  ['by night', 'night', '2026-06-29T20:30Z'],
] as const) {
  test(`the words can be read on the picture ${when}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, `/?sky=${sky}`, time)
    await page.waitForLoadState('networkidle')
    await inEverySize(page, async () => {
      const [title, text] = await words(page)
      for (const [word, least] of [
        [title, 3], // large text
        [text, 4.5],
      ] as const) {
        // the ground with the shadow of the letters, but without the letters
        const style = 'h1, p { color: transparent !important }'
        const colours = await read(page, await page.screenshot({ clip: word?.clip, style }))
        // one dot in two hundred may be darker, and one lighter: a star is not a ground
        const grounds = colours.map(luminance).sort((a, b) => a - b)
        for (const share of [0.005, 0.995]) {
          const ground = grounds[Math.floor(grounds.length * share)] ?? 0
          expect(contrast(luminance(word?.colour ?? []), ground)).toBeGreaterThanOrEqual(least)
        }
      }
    })
  })
}

test('he makes room when the words above him grow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  await scene(page, 'hero')
  const top = async () => (await him(page))?.top ?? 0
  const before = await top()
  await page.addStyleTag({ content: 'h1 { padding-bottom: 60px }' })
  await expect.poll(top).toBeGreaterThan(before + 20)
})

test.describe('with a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('a tap a few pixels beside him still counts', async ({ page }) => {
    await open(page)
    await scene(page, 'hero')
    const wide = async () => {
      const { left, right } = (await him(page)) ?? { left: 0, right: 0 }
      return right - left
    }
    const finger = await wide()
    await page.addStyleTag({ content: '#hero polygon { stroke-width: 0 }' })
    expect(finger - (await wide())).toBeGreaterThanOrEqual(8)
  })
})
