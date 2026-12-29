import { expect, it } from 'vitest'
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
