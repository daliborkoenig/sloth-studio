import { expect, it } from 'vitest'
import { filtered } from '../../../src/scripts/sloth/colours.ts'

// worked out by hand from the standard's matrix: a quarter turn makes red out of what was blue
it('turns the colours the way a CSS filter does', () => {
  const [red] = filtered([1, 1, 90])
  expect(red.map((share) => Number(share.toFixed(6)) + 0)).toEqual([0, 0, 1])
})
