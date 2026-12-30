import { describe, expect, it, vi } from 'vitest'
import { page, server, userEvent } from 'vitest/browser'
import { TIRED } from '../../../src/scripts/sloth/moods.ts'
import { live, look, open, scene, stage } from '../open.tsx'

const button = page.getByRole('button', { name: 'How this page works' })
const back = page.getByRole('button', { name: 'Back to the page' })
const time = page.getByRole('slider', { name: 'Time of day' })
const isOn = () => document.documentElement.dataset.xray === 'on'

// shortcut: Firefox crashes when one page after the other is opened and taken down here with the wipe, which is not what
// a visitor does. It turns without the wipe until the reason is found
if (server.browser === 'firefox') {
  Reflect.deleteProperty(Document.prototype, 'startViewTransition')
}

const turnOn = async (address = '?sky=day') => {
  open(address)
  await scene('hero')
  await button.click()
  await vi.waitUntil(isOn, 10_000)
}

it('turns the page into its blueprint and back, by its button and by Escape', async () => {
  await turnOn()
  await expect.element(back).toBeVisible()
  await expect.element(page.getByText('one flat painting!')).toBeVisible()
  await expect.element(page.getByText('the whole sky around him')).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await vi.waitUntil(() => !isOn(), 10_000)
  await expect.element(page.getByText('one flat painting!')).not.toBeVisible()
  await expect.element(button).toBeInTheDocument()
})

it('says how high the sun is at another time of the day, and forgets it when it is off', async () => {
  await turnOn()
  await time.fill('0')
  await expect.element(page.getByText(/° down$/).first()).toBeVisible()
  await expect.element(time).toHaveAttribute('aria-valuetext', '00:00')
  await time.fill('720')
  await expect.element(time).toHaveAttribute('aria-valuetext', '12:00')
  await userEvent.keyboard('{Escape}')
  await vi.waitUntil(() => !isOn(), 10_000)
  await button.click()
  await vi.waitUntil(isOn, 10_000)
  await expect.element(time).toHaveAttribute('aria-valuetext', '12:00') // the clock of the test
})

it('fills him with the colour of the paper, although nothing moves', async () => {
  await turnOn()
  /** How much of the first scene has a colour. */
  const share = async ([r, g, b]: readonly [number, number, number]) => {
    const near = (red: number, green: number, blue: number) =>
      Math.hypot(red - r, green - g, blue - b) < 5
    return (await look(stage(), near)).length / (stage().clientWidth * stage().clientHeight)
  }
  // the page turns with a wipe: first the paper has to be there
  await expect.poll(() => share([16, 66, 95]), { timeout: 10_000 }).toBeGreaterThan(0.4)
  // the ground of the painted page by day
  expect(await share([213, 230, 216])).toBeLessThan(0.01)
})

it('stands at the end of the page, and shows its top when it is pressed', async () => {
  open()
  await scene('hero')
  scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  await expect.element(button).toBeInViewport()
  await button.click()
  await vi.waitUntil(isOn, 10_000)
  await expect.poll(() => scrollY).toBe(0)
  // the way back is in sight, and still has the keyboard
  await expect.element(back).toBeInViewport()
  await expect.element(back).toHaveFocus()
})

it('is only there where its notes have room, and goes when the window gets too small', async () => {
  await page.viewport(1199, 768)
  open()
  await scene('hero')
  await expect.element(button).not.toBeInTheDocument()
  await page.viewport(1200, 768)
  await button.click()
  await vi.waitUntil(isOn, 10_000)
  await page.viewport(1199, 768)
  await expect.element(page.getByText('one flat painting!')).not.toBeVisible()
  await expect.element(back).not.toBeInTheDocument()
  await expect.element(button).not.toBeInTheDocument()
  await page.viewport(1200, 768)
  await expect.element(button).toBeInTheDocument()
})

it('goes on breathing in lines', async () => {
  await turnOn()
  // without a graphics card his body rests; his breath is drawn all the same
  const breath = () => document.querySelector('.wave')?.getAttribute('d')
  const before = breath()
  live(1500)
  expect(breath()).not.toBe(before)
})

describe('what he looks at', () => {
  const sight = () => document.querySelector('.sight')?.getAttribute('d') ?? ''
  /** Where the two lines from his eyes end, on the screen. */
  const ends = () => {
    const { left = 0, top = 0 } = document.querySelector('#top')?.getBoundingClientRect() ?? {}
    return [...sight().matchAll(/L([\d.-]+) ([\d.-]+)/g)].map(
      ([, x, y]) => [Number(x) + left, Number(y) + top] as const,
    )
  }
  const point = (clientX: number, clientY: number) => {
    dispatchEvent(new PointerEvent('pointermove', { clientX, clientY }))
    live(100)
  }

  /** The page has its new colours a moment before everything is drawn. */
  const turnOnAndLook = async () => {
    await turnOn()
    // the click may have scrolled him out of sight
    scrollTo({ top: 0, behavior: 'instant' })
    await vi.waitUntil(() => {
      point(40, 300)
      return sight() !== ''
    }, 10_000)
  }

  it('draws a line from each eye to the pointer, and takes it along', async () => {
    await turnOnAndLook()
    for (const [x, y] of [
      [40, 300],
      [innerWidth - 40, 320],
    ] as const) {
      point(x, y)
      expect(ends()).toHaveLength(2)
      for (const [endX, endY] of ends()) {
        expect(Math.hypot(endX - x, endY - y)).toBeLessThan(20)
      }
    }
  })

  it('draws no line to a place below the first scene, nor from closed eyes', async () => {
    await turnOnAndLook()
    point(40, 20_000)
    expect(sight()).toBe('')
    point(40, 300)
    expect(sight()).not.toBe('')
    live(TIRED + 200)
    expect(sight()).toBe('')
  })
})
