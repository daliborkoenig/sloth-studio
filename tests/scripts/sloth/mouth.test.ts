import { describe, expect, it } from 'vitest'
import { mix, mouthPaths, MOUTHS } from '../../../src/scripts/sloth/mouth.ts'

/** The highest and the widest place of a path, from the numbers in it. */
const reach = (path: string) => {
  const numbers = (path.replace(/A[\d.]+ [\d.]+ 0 1 1/g, ' ').match(/-?[\d.]+/g) ?? []).map(Number)
  const [xs, ys] = [numbers.filter((_, i) => i % 2 === 0), numbers.filter((_, i) => i % 2 === 1)]
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys) }
}

describe('his mouth', () => {
  it.each(['smile', 'calm', 'sleep'] as const)('is a closed line: %s', (name) => {
    expect(mouthPaths(MOUTHS[name]).open).toBe('')
  })

  it('when he laughs, what is open stays inside the bow, from corner to corner', () => {
    for (const how of [0.1, 0.5, 1]) {
      const { bow, open } = mouthPaths(mix(MOUTHS.smile, MOUTHS.laugh, how))
      expect(open).not.toBe('')
      expect(reach(open).left).toBeGreaterThan(reach(bow).left)
      expect(reach(open).right).toBeLessThan(reach(bow).right)
      expect(reach(open).top).toBeGreaterThan(reach(bow).top)
    }
  })

  it('is wholly the other one at the end of the way', () => {
    expect(mix(MOUTHS.sleep, MOUTHS.yawn, 1)).toEqual(MOUTHS.yawn)
  })

  it('when he yawns, the bow runs around what is open', () => {
    const { bow, open } = mouthPaths(MOUTHS.yawn)
    expect(open).not.toBe('')
    expect(open).toBe(bow)
  })
})
