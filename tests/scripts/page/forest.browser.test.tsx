import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { woodIn } from '../../../src/scripts/xray/air.ts'
import { live, open, scene, slow } from '../open.tsx'

it('the forest moves a little with his head, until the computer turns out to be slow', async () => {
  open()
  await scene('hero')
  const forest = document.querySelector('#top > div')
  /** Where the forest is once he has looked to a place for a while. */
  const lookedTo = (clientX: number, milliseconds = 2000) => {
    window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY: 400 }))
    live(milliseconds)
    return forest?.getBoundingClientRect().x ?? 0
  }
  // it goes the other way
  expect(lookedTo(5)).toBeGreaterThan(lookedTo(1360) + 5)
  slow(60)
  const resting = lookedTo(5, 9000)
  expect(lookedTo(1360)).toBe(resting)
})

describe('the forest behind the whole page', () => {
  const box = () => document.querySelector('#top > div')?.getBoundingClientRect() ?? new DOMRect()
  /** Scrolls down by a share of the way, and waits for the picture in which the forest has followed. */
  const down = async (share: number) => {
    const top = (document.documentElement.scrollHeight - innerHeight) * share
    scrollTo({ top, behavior: 'instant' })
    await page.screenshot({ save: false })
    return top
  }

  it.each([
    [1440, 900],
    [3440, 1440],
    [390, 844],
  ])('fills a window of %i x %i, from the top of the page to its end', async (width, height) => {
    await page.viewport(width, height)
    open()
    await scene('hero')
    expect(document.querySelector('#top')?.clientHeight).toBeGreaterThanOrEqual(height)
    for (const share of [0, 0.5, 1]) {
      await down(share)
      const { left, right, top, bottom } = box()
      expect(Math.max(left, top)).toBeLessThanOrEqual(0)
      expect(right).toBeGreaterThanOrEqual(width)
      expect(bottom).toBeGreaterThanOrEqual(height)
    }
  })

  it.runIf(CSS.supports('animation-timeline: scroll()'))(
    'goes up more slowly than the page, and ends with its floor at the bottom',
    async () => {
      open()
      await scene('hero')
      await down(0)
      const start = box().top
      const way = await down(1)
      expect(start - box().top).toBeGreaterThan(100)
      expect(start - box().top).toBeLessThan(way / 2)
      expect(box().bottom - innerHeight).toBeLessThan(innerHeight * 0.05)
    },
  )

  // in both windows the great tree is taller than the page
  it.each([
    [3440, 1440],
    [1024, 1366],
  ])('ends with the footer in a window of %i x %i', async (width, height) => {
    await page.viewport(width, height)
    open()
    await scene('hero')
    // not `down`: its screenshot scrolls back to the end of the body
    scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    const footer = page.getByRole('contentinfo').element().getBoundingClientRect()
    expect(Math.abs(footer.bottom - innerHeight)).toBeLessThan(1)
  })

  it.each([
    [1440, 900],
    [2560, 1000],
    [390, 844],
  ])('is where X-ray draws it in a window of %i x %i', async (width, height) => {
    await page.viewport(width, height)
    open('?sky=day&pose=left')
    await scene('hero')
    await down(0)
    const drawn = woodIn(innerWidth, innerHeight)
    const { x, y, width: across, height: high } = box()
    for (const [one, other] of [
      [drawn.x, x],
      [drawn.y, y],
      [drawn.width, across],
      [drawn.height, high],
    ] as const) {
      expect(Math.abs(one - other)).toBeLessThan(1)
    }
  })
})
