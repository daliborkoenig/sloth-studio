import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { live, open, scene, stage } from '../open.tsx'

/** Where the strip of pictures stands, under the box that shows one of them. */
const place = () => {
  const strip = stage('top').querySelector('.water i')
  const box = strip?.parentElement
  return (strip?.getBoundingClientRect().top ?? 0) - (box?.getBoundingClientRect().top ?? 0)
}
/** How many waters are seen: a second one over a strip would stand still on it. */
const waters = () =>
  [...stage('top').querySelectorAll('.water i')].filter((i) => i.getBoundingClientRect().height > 0)
    .length
const high = () => stage('top').querySelector('.water')?.getBoundingClientRect().height ?? 0

it('goes through eight pictures, one after the other, and begins again; a pause stops it', async () => {
  open()
  document.documentElement.dataset.scene = 'river'
  await scene('hero')
  expect(waters()).toBe(1)
  const seen = new Set<number>()
  for (let i = 0; i < 200; i++) {
    live(20)
    seen.add(Math.round(-place() / high()))
    // it always shows a whole picture
    expect(Math.abs(place() / high() - Math.round(place() / high()))).toBeLessThan(0.02)
  }
  expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
  const paused = place()
  live(2000)
  expect(place()).toBe(paused)
})

it('stands still for a visitor whose system asks for less motion', async () => {
  const ask = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    ask(query === '(prefers-reduced-motion: reduce)' ? 'all' : query),
  )
  open()
  await scene('hero')
  const before = place()
  live(3000)
  expect(place()).toBe(before)
})

it.each([
  ['bay', 1],
  ['waterfall', 2],
])('glides on without an end until a pause stops it: %s', async (place, count) => {
  open()
  document.documentElement.dataset.scene = place
  await scene('hero')
  const flows = () => {
    const moves = stage('top').querySelector('.water')?.getAnimations({ subtree: true })
    return new Set(moves?.map(({ playState }) => playState))
  }
  expect(waters()).toBe(count)
  expect(flows()).toEqual(new Set(['running']))
  await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
  expect(flows()).toEqual(new Set(['paused']))
})
