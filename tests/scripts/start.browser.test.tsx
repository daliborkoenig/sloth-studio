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
    // in the first scene the tree he lies on is there too
    expect(stage(id).querySelectorAll(':scope > :not(.tree)')).toHaveLength(1)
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
  // only the sky asks whether the address has something
  vi.spyOn(URLSearchParams.prototype, 'has').mockImplementation(() => {
    throw new Error('The sky fails')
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
    const [air] = night.element().querySelectorAll('rect')
    expect(air && getComputedStyle(air).fill).toBe('rgb(22, 48, 79)')
    await scene('hero') // React is not ended in the middle of its start
  })
})

it('brings the night by itself when the clock runs fast', async () => {
  open('?sky=day&speed=600', { time: '2026-06-21T16:30Z' }) // two hours, twelve seconds
  await scene('hero')
  await expect.element(night).not.toBeChecked()
  live(13_000)
  await expect.element(night).toBeChecked()
})

it('his eyes follow the pointer', async () => {
  open()
  const him = await scene('hero')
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
  point(5)
  const left = await vi.waitUntil(() => gaze(him) || undefined)
  point(1360)
  await vi.waitFor(() => {
    expect(gaze(him)).toBeGreaterThan(left + 0.5)
  })
})

/** Whether the butterfly sits at the upper edge of his right half, far from his face. */
const onHisBack = () => {
  const box = document.getElementById('fly')?.getBoundingClientRect() ?? new DOMRect()
  const him = stage('hero').querySelector('polygon')?.getBoundingClientRect() ?? new DOMRect()
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  return x > him.x + him.width * 0.6 && x < him.right && Math.abs(y - him.y) < him.height * 0.3
}

it('the butterfly follows the pointer, and when that rests it sits down on a twig, later on his back', async () => {
  open('?sky=day&butterfly=morpho')
  const hero = await scene('hero')
  const fly = () => document.getElementById('fly')?.getBoundingClientRect() ?? new DOMRect()
  /** How far its middle is from a place. */
  const away = (x: number, y: number) =>
    Math.hypot(fly().x + fly().width / 2 - x, fly().y + fly().height / 2 - y)
  /** How much its wings and its place change in half a second. */
  const moves = () => {
    const [wings, places] = [new Array<number>(), new Array<number>()]
    for (let i = 0; i < 25; i++) {
      live(20)
      wings.push(document.getElementById('fly-near')?.getBoundingClientRect().height ?? 0)
      places.push(fly().y)
    }
    return [wings, places].map((all) => Math.max(...all) - Math.min(...all))
  }
  window.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 300 }))
  live(2000)
  expect(away(200, 300)).toBeLessThan(70)
  const [beats = 0, bobs = 0] = moves()
  expect(beats).toBeGreaterThan(8)
  expect(bobs).toBeGreaterThan(2)

  live(7000)
  const tree = hero.querySelector('.tree')?.getBoundingClientRect() ?? new DOMRect()
  // the tip of the left twig in the picture of the tree; its feet reach a little under its middle
  expect(away(tree.x + tree.width * 0.468, tree.y + tree.height * 0.431)).toBeLessThan(10)
  const [folded = Infinity, hovers = Infinity] = moves()
  expect(folded).toBeLessThan(beats / 2)
  expect(hovers).toBeLessThan(0.5)

  live(14_000)
  expect(onHisBack()).toBe(true)
})

it('another visit brings another butterfly', async () => {
  const chance = vi.spyOn(Math, 'random')
  const drawn = async (value: number) => {
    chance.mockReturnValue(value)
    open()
    await scene('hero')
    return document.getElementById('fly-near')?.innerHTML
  }
  expect(await drawn(0)).not.toBe(await drawn(0.9))
})

it('on a phone, where no twig is seen, the butterfly sits down on his back', async () => {
  await page.viewport(390, 844)
  open()
  await scene('hero')
  live(9000)
  expect(onHisBack()).toBe(true)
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
