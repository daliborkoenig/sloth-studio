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
      await scene(page, 'hero')
      // made after the page's own observers, so it hears of the new size after them
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            new ResizeObserver(() => {
              done()
            }).observe(document.body)
          }),
      )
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
    .or(page.getByRole('link', { name: "See what I'm working on" }))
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

test('he is whole, under the words or beside them, and his branch comes in from the right', async ({
  page,
}) => {
  await open(page)
  await inEverySize(page, async (width, height) => {
    const { left, right, middle } = (await him(page)) ?? { left: 0, right: 0, middle: 0 }
    if (width <= 900) {
      expect(Math.abs(middle - width / 2)).toBeLessThan(width * 0.03)
    } else {
      const ends = (await words(page)).map(({ clip }) => clip.x + clip.width)
      expect(left).toBeGreaterThan(Math.max(...ends))
    }
    // looked at every four pixels: cut off, he would reach the first or the last of them
    expect(left).toBeGreaterThan(0)
    expect(right).toBeLessThan(width - 4)
    // down to his claws, where the window is too low for all of him
    const end = await page.locator('#hero').evaluate((e) => {
      e.scrollIntoView({ block: 'end', behavior: 'instant' })
      return e.getBoundingClientRect().bottom
    })
    expect((await him(page))?.bottom).toBeLessThan(end - 4)
    await scene(page, 'hero')
    // on the left it ends in twigs, on a wide window before the edge
    const clip = { x: width - 2, y: 0, width: 2, height }
    const [edge, bare] = [
      await page.screenshot({ clip }),
      await page.screenshot({ clip, style: NOBODY }),
    ]
    expect(await differ(page, edge, bare)).toBeGreaterThan(40)
  })
})

test('no word touches him, not even at his highest', async ({ page }) => {
  await withCard(page)
  await open(page, '/?sky=day&pose=left')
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

for (const [when, sky, time] of [
  ['in the morning', 'day', '2026-06-21T07:30Z'],
  ['at noon', 'day', NOON],
  ['at dawn', 'day', '2026-03-20T05:50Z'],
  ['at the last light', 'day', '2026-03-20T18:25Z'],
  ['by night', 'night', '2026-06-29T20:30Z'],
  ['with the full moon behind the title', 'night', '2027-02-19T19:10Z'],
  ['with the full moon behind the sentence', 'night', '2027-02-20T18:40Z'],
] as const) {
  for (const place of ['bay', 'waterfall', 'river']) {
    test(`${place}: the words can be read on the picture ${when}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await open(page, `/?sky=${sky}&scene=${place}`, time)
      await page.waitForLoadState('networkidle')
      await inEverySize(page, async () => {
        // the moon fades when it comes behind the words
        await page.evaluate(() =>
          Promise.all(document.getAnimations().map((fade) => fade.finished)),
        )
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
}

test.describe('in Zagreb', () => {
  test.use({ timezoneId: 'Europe/Zagreb' })

  test('the logo can be seen when the full moon passes behind it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1366, height: 768 })
    await open(page, '/?sky=night', '2026-12-23T19:45Z')
    await scene(page, 'hero')
    await page.waitForLoadState('networkidle')
    const logo = page.getByRole('link', { name: 'Sloth Studio' }).first()
    const clip = (await logo.boundingBox()) ?? undefined
    // the ground behind its white letters
    const style = 'header a { visibility: hidden !important }'
    const grounds = (await read(page, await page.screenshot({ clip, style }))).map(luminance)
    expect(contrast(1, Math.max(...grounds))).toBeGreaterThan(4.5)
  })
})

test.describe('with a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('a tap a few pixels beside him still makes him laugh', async ({ page }) => {
    await open(page)
    const stage = await scene(page, 'hero')
    // from the left into the middle of him: the first place that counts, with and without the wide edge of a finger
    const { top, bottom } = (await him(page)) ?? { top: 0, bottom: 0 }
    const edge = () =>
      stage.evaluate(
        (e, y) => {
          const { left, right } = e.getBoundingClientRect()
          for (let x = Math.ceil(left); x < right; x++) {
            const top = document.elementFromPoint(x, y)
            if (top && e.contains(top) && getComputedStyle(top).cursor === 'pointer') {
              return { x, y }
            }
          }
          throw new Error('He is nowhere')
        },
        (top + bottom) / 2,
      )
    const wide = await edge()
    const bare = await page.addStyleTag({ content: '#hero * { stroke-width: 0 !important }' })
    expect((await edge()).x - wide.x).toBeGreaterThanOrEqual(4)
    await bare.evaluate((e) => {
      e.parentNode?.removeChild(e)
    })
    /** The dark inside of his mouth, which he shows when he laughs. */
    const laughs = () =>
      stage.evaluate((e) =>
        [...e.querySelectorAll('path')].some(
          (path) => getComputedStyle(path).fill === 'rgb(74, 21, 18)' && path.getAttribute('d'),
        ),
      )
    expect(await laughs()).toBe(false)
    await page.touchscreen.tap(wide.x + 1, wide.y)
    await page.clock.runFor(300)
    expect(await laughs()).toBe(true)
  })
})

test.describe('on a phone with twice as many dots', () => {
  test.use({ deviceScaleFactor: 2, viewport: { width: 390, height: 844 } })

  test('he is drawn twice as fine', async ({ page }) => {
    await open(page)
    const canvas = (await scene(page, 'hero')).locator('canvas')
    expect(await canvas.evaluate((c: HTMLCanvasElement) => c.width / c.clientWidth)).toBeCloseTo(
      2,
      1,
    )
  })
})
