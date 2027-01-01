import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { live, open, scene, stage } from '../open.tsx'

/** How many waters are seen. */
const waters = () =>
  [...stage('top').querySelectorAll('.water i')].filter((i) => i.getBoundingClientRect().height > 0)
    .length

/** How strong the streaks are on a piece of the nearest bend of the river, all of it water; undefined: it is not drawn. */
const [WIDE, HIGH] = [120, 16]
const piece = () => {
  const canvas = stage('top').querySelector<HTMLCanvasElement>('.water canvas')
  const data = canvas?.getContext('2d')?.getImageData(716, 382, WIDE, HIGH).data
  return data && Array.from({ length: WIDE * HIGH }, (_, i) => data[i * 4 + 3] ?? 0)
}
const river = async () => {
  open()
  document.documentElement.dataset.scene = 'river'
  await scene('hero')
}

it('the river flows towards the eye until a pause stops it', async () => {
  await river()
  await vi.waitUntil(() => {
    live(20)
    return piece()?.some(Boolean)
  })
  const before = piece() ?? []
  live(200)
  const after = piece() ?? []
  /** How little the two pieces differ when the later one is moved back by so many dots. */
  const apart = (dots: number) =>
    before.reduce((sum, value, i) => {
      const x = i % WIDE
      return x < 20 || x >= WIDE - 20 ? sum : sum + Math.abs(value - (after[i + dots] ?? 0))
    }, 0)
  // here the river flows to the left, and a little down
  expect(apart(-6)).toBeLessThan(apart(6) * 0.75)

  await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
  const paused = piece()
  live(2000)
  expect(piece()).toEqual(paused)
})

it('the river stands still for a visitor whose system asks for less motion', async () => {
  const ask = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    ask(query === '(prefers-reduced-motion: reduce)' ? 'all' : query),
  )
  await river()
  live(3000)
  expect(piece()).toBeUndefined()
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
