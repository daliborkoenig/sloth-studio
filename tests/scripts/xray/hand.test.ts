import { describe, expect, it } from 'vitest'
import { noise } from '../../../src/scripts/numbers.ts'
import { arrow, steps, stroke } from '../../../src/scripts/xray/hand.ts'

describe('the hand', () => {
  it('draws the same line in the same place every time, and never a straight one', () => {
    const line = stroke([0, 0], [100, 0], 7)
    expect(stroke([0, 0], [100, 0], 7)).toBe(line)
    expect(stroke([0, 0], [100, 0], 8)).not.toBe(line)
    expect(line).not.toMatch(/C[\d.]+ 0 /)
  })

  it('gives an arrow two short lines that end where it does', () => {
    expect(arrow([0, 0], [60, 20], 3).match(/60 20/g)).toHaveLength(3)
  })

  it('trembles by half a step at most', () => {
    for (const seed of steps(0, 200, 1)) {
      expect(Math.abs(noise(seed))).toBeLessThanOrEqual(0.5)
    }
  })
})
