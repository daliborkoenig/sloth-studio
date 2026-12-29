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
})
