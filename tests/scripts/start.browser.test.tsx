/* eslint-disable @typescript-eslint/unbound-method -- the browser's own methods are kept and called on their objects */
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { live, open, scene, stage } from './open.tsx'

const night = page.getByRole('switch', { name: 'Night' })

it('starts every scene once and says nothing in the console', async () => {
  const heard = vi.spyOn(console, 'error')
  open()
  for (const id of ['hero', 'trip']) {
    expect((await scene(id)).querySelectorAll('canvas')).toHaveLength(1)
  }
  expect(heard).not.toHaveBeenCalled()
  // two sloths share the names of their parts, but no address within the page
  const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id)
  expect(new Set(ids).size).toBe(ids.length)
})

it('moves for an address that asks for a pose there is not', async () => {
  open('?pose=constructor')
  await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
})

it('says which moment the sky shows only when the address asks for one', async () => {
  const label = page.getByText(/\d\d:\d\d/)
  open()
  await scene('hero')
  await expect.element(label).not.toBeInTheDocument()
  open('?sky=day&at=2026-06-21T09:30')
  await expect.element(label).toHaveTextContent('21 Jun, 09:30')
})

it('shows the page without scripts when the start fails half-way', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const told = vi.spyOn(window, 'reportError').mockReturnValue()
  open()
  await expect.poll(() => stage().querySelectorAll('img')).toHaveLength(1)
  await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect.element(page.getByRole('button')).not.toBeInTheDocument()
  expect(told).toHaveBeenCalled()
})

it('leaves nothing running when a later scene fails to start, and shows the still sloth', async () => {
  const { observe } = IntersectionObserver.prototype
  vi.spyOn(IntersectionObserver.prototype, 'observe').mockImplementation(function (
    this: IntersectionObserver,
    target,
  ) {
    if (target.id === 'trip') {
      throw new Error('This scene fails')
    }
    observe.call(this, target)
  })
  const told = vi.spyOn(window, 'reportError').mockReturnValue()
  const asked = vi.spyOn(window, 'fetch')
  open('?sky=night')
  for (const id of ['hero', 'trip']) {
    await expect.poll(() => stage(id).querySelectorAll('img')).toHaveLength(1)
    expect(stage(id).children).toHaveLength(1)
  }
  expect(told).toHaveBeenCalled()
  live(5000)
  await expect.poll(() => vi.getTimerCount()).toBe(0)
  // no scene has gone on to its painting, and no firefly glows
  expect(asked).not.toHaveBeenCalled()
  const endless = document
    .getAnimations()
    .filter((a) => a.effect?.getTiming().iterations === Infinity)
  expect(endless).toEqual([])
  expect(stage().classList).not.toContain('ready')
})

it('leaves every line of the chat to be read when the start fails after it', async () => {
  const ask = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    if (query.includes('color-scheme')) {
      throw new Error('The sky fails')
    }
    return ask(query)
  })
  const told = vi.spyOn(window, 'reportError').mockReturnValue()
  open('?sky=day', { show: 'chat' })
  await expect.poll(() => told.mock.calls.length).toBeGreaterThan(0)
  const line = page.getByText('Fair point. Take your time.').element()
  expect(getComputedStyle(line).opacity).toBe('1')
})

describe('the buttons', () => {
  it('pauses everything, says what the button does next, and goes on', async () => {
    open('?sky=night')
    const face = (await scene('hero')).querySelector('svg')
    const butterfly = () => document.getElementById('fly')?.getBoundingClientRect().x
    // the fireflies and the wings, which the style sheets move
    const moving = () => document.getAnimations().filter((a) => a.playState === 'running').length
    expect(moving()).toBeGreaterThan(0)
    await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
    const play = page.getByRole('button', { name: 'Play animation' })
    await expect.element(play).toBeVisible()
    expect(moving()).toBe(0)
    const [before, place] = [face?.innerHTML, butterfly()]
    live(2000)
    expect(face?.innerHTML).toBe(before)
    expect(butterfly()).toBe(place)
    await userEvent.click(play)
    await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
    live(2000)
    expect(face?.innerHTML).not.toBe(before)
    expect(butterfly()).not.toBe(place)
  })

  it('goes on at the same pace after a quick pause and play', async () => {
    open()
    await scene('hero')
    const asked = vi.spyOn(window, 'requestAnimationFrame')
    live(1000)
    const pace = asked.mock.calls.length
    expect(pace).toBeGreaterThan(50)
    // the clock stands still, so no picture comes between the two
    await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
    await userEvent.click(page.getByRole('button', { name: 'Play animation' }))
    asked.mockClear()
    live(1000)
    expect(asked.mock.calls.length).toBeLessThan(pace * 1.5)
  })

  it('shows the switch by night from the first moment, before the scripts have started', async () => {
    open('?sky=night')
    const knob = night.element().querySelector('i')
    expect(knob && getComputedStyle(knob).transform).toMatch(/^matrix/)
    await scene('hero') // React is not ended in the middle of its start
  })
})

it('brings the night by itself when the clock runs fast', async () => {
  open('?sky=day&speed=600', { time: '2026-06-21T16:00' }) // two hours, twelve seconds
  await scene('hero')
  await expect.element(night).not.toBeChecked()
  live(13_000)
  await expect.element(night).toBeChecked()
})

it('his eyes and the eyes in the name follow the pointer', async () => {
  open()
  const him = await scene('hero')
  const name = page.getByRole('link', { name: 'Sloth Studio' }).element()
  await vi.waitUntil(() => name.querySelector('circle'), 5000)
  const point = (clientX: number) => {
    window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY: 400 }))
    live(1000)
  }
  /** Where the eyes look, from left to right; nothing while they blink. */
  const gaze = (of: Element) => {
    const seen = [...of.querySelectorAll('circle')].map((c) => c.getBoundingClientRect())
    const open = seen.filter(({ width }) => width > 0)
    return open.reduce((sum, { x }) => sum + x, 0) / open.length
  }
  for (const eyes of [him, name]) {
    point(5)
    const left = await vi.waitUntil(() => gaze(eyes) || undefined)
    point(1360)
    await vi.waitFor(() => {
      expect(gaze(eyes)).toBeGreaterThan(left + 0.5)
    })
  }
})

it('the butterfly follows the pointer, and when that rests she sits down on his nose', async () => {
  open()
  const him = (await scene('hero')).querySelector('polygon')
  const fly = document.getElementById('fly')
  const wing = fly?.querySelector('g')
  /** How far she is from a place. */
  const away = (x: number, y: number) => {
    const box = fly?.getBoundingClientRect() ?? new DOMRect()
    return Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y)
  }
  /** How long one beat of her wings takes, in seconds. */
  const flap = () => (wing ? parseFloat(getComputedStyle(wing).animationDuration) : 0)
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 300 }))
  live(2000)
  expect(away(200, 300)).toBeLessThan(40)
  const flying = flap()
  expect(flying).toBeGreaterThan(0)
  live(6500)
  // his head is the left end of him
  const { x, y, width, height } = him?.getBoundingClientRect() ?? new DOMRect()
  expect(away(x + width * 0.27, y + height * 0.43)).toBeLessThan(40)
  expect(flap()).toBeGreaterThan(flying * 2)
})

it('the eyes in the name close when he sleeps, and open with the next movement', async () => {
  open()
  await scene('hero')
  const name = page.getByRole('link', { name: 'Sloth Studio' }).element()
  await vi.waitUntil(() => name.querySelector('circle'), 5000)
  /** The lines of closed eyes that can be seen. */
  const closed = () =>
    [...name.querySelectorAll('path[fill=none]')].filter((e) => e.getBoundingClientRect().width > 0)
  live(3000)
  expect(closed()).toHaveLength(0)
  live(12_000)
  expect(closed()).toHaveLength(2)
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 300 }))
  live(1500)
  expect(closed()).toHaveLength(0)
})

describe('an app moved out of the template', () => {
  /** Lets time pass to a second of something that repeats itself. */
  const wait = (second: number, cycle: number) => {
    live(Math.round(((cycle + second - ((performance.now() / 1000) % cycle)) % cycle) * 1000))
  }

  it('FortyTwo: he moves, and the chat starts empty and then speaks', async () => {
    open('?sky=day', { show: 'chat' })
    const face = (await scene('chat')).querySelector('svg')
    const before = face?.innerHTML
    const seen = (words: string) => getComputedStyle(page.getByText(words).element()).opacity
    wait(4, 11)
    expect(face?.innerHTML).not.toBe(before)
    await expect.poll(() => seen('Are you awake?')).toBe('1')
    expect(seen('Fair point. Take your time.')).toBe('0')
    wait(9, 11)
    await expect.poll(() => seen('Fair point. Take your time.')).toBe('1')
  })

  it('FortyTwo where nothing moves: every line of the chat is there', async () => {
    open('?sky=day&pose=bent', { show: 'chat' })
    await scene('chat')
    for (const words of ['Are you awake?', 'Fair point. Take your time.']) {
      expect(getComputedStyle(page.getByText(words).element()).opacity).toBe('1')
    }
  })

  it('Sloth Tracking: he moves, and the screen finds a face and turns it into a sloth', async () => {
    open('?sky=day', { show: 'desk' })
    const eye = (await scene('desk')).querySelector('g')
    const before = eye?.innerHTML
    wait(2, 9)
    expect(eye?.innerHTML).not.toBe(before)
    expect(page.getByText('Face found').query()).toBeVisible()
    wait(5, 9)
    expect(page.getByText('Sloth found').query()).toBeVisible()
  })

  it('Sloth Tracking where nothing moves: the screen has found the sloth', async () => {
    open('?sky=day&pose=bent', { show: 'desk' })
    await scene('desk')
    expect(page.getByText('Sloth found').query()).toBeVisible()
  })
})
