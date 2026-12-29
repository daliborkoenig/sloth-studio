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
    const butterfly = document.getElementById('fly')
    // the fireflies and the wings, which the style sheets move
    const moving = () => document.getAnimations().filter((a) => a.playState === 'running').length
    expect(moving()).toBeGreaterThan(0)
    await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
    const play = page.getByRole('button', { name: 'Play animation' })
    await expect.element(play).toBeVisible()
    expect(moving()).toBe(0)
    const [before, place] = [face?.innerHTML, butterfly?.style.transform]
    live(2000)
    expect(face?.innerHTML).toBe(before)
    expect(butterfly?.style.transform).toBe(place)
    await userEvent.click(play)
    await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
    live(2000)
    expect(face?.innerHTML).not.toBe(before)
    expect(butterfly?.style.transform).not.toBe(place)
  })

  it('shows the switch by night from the first moment, before the scripts have started', async () => {
    open('?sky=night')
    const knob = night.element().querySelector('i')
    expect(night.element().getAttribute('aria-checked')).toBe('false')
    expect(knob && getComputedStyle(knob).transform).toMatch(/^matrix/)
    await scene('hero') // React is not ended in the middle of its start
  })

  it('switches to the night and back', async () => {
    open()
    await scene('hero')
    await userEvent.click(night)
    await expect.element(night).toBeChecked()
    await userEvent.click(night)
    await expect.element(night).not.toBeChecked()
  })
})

it('goes on as usual when the address asks for a pose that does not exist', async () => {
  open('?sky=day&pose=constructor')
  await scene('hero')
  await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
})

it('brings the night by itself when the clock runs fast', async () => {
  open('?sky=day&speed=600', { time: '2026-06-21T17:50' })
  await scene('hero')
  await expect.element(night).not.toBeChecked()
  live(2000)
  await expect.element(night).toBeChecked()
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
