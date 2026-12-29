import { describe, expect, it } from 'vitest'
import { approach } from '../../src/scripts/numbers.ts'

describe('a soft approach', () => {
  it('has gone two thirds of the way after its time', () => {
    expect(approach(0, 1, 1, 1)).toBeCloseTo(0.632, 3)
    expect(approach(5, 3, 0.2, 0.2)).toBeCloseTo(5 - 2 * 0.632, 3)
  })

  it('comes to the same place however many steps it takes', () => {
    expect(approach(approach(2, 8, 0.1, 0.5), 8, 0.1, 0.5)).toBeCloseTo(
      approach(2, 8, 0.2, 0.5),
      10,
    )
  })
})
