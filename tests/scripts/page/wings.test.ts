import { describe, expect, it } from 'vitest'
import { inSpace, wingOf } from '../../../src/scripts/page/wings.ts'

describe('a butterfly in space', () => {
  it('looks to the right, at us and to the left, with its head up', () => {
    const head = (turn: number) => inSpace({ turn, nose: 30 })(10, 0, 0)
    expect(head(0)[0]).toBeGreaterThan(8)
    expect(head(180)[0]).toBeLessThan(-8)
    expect(Math.abs(head(90)[0])).toBeLessThan(0.01)
    // up on a screen is less
    expect(head(0)[1]).toBeLessThan(0)
  })

  it.each([
    ['level wings show their upper sides', 0, [true, true]],
    ['folded wings show an under side in front and hide the other', 88, [false, true]],
  ])('%s', (_, raised, sides) => {
    const look = { turn: 0, nose: 0 }
    const wings = ([1, -1] as const).map((side) => wingOf(look, side, raised))
    // the one in front first
    wings.sort((a, b) => b.near - a.near)
    expect(wings.map(({ isUpper }) => isUpper)).toEqual(sides)
  })

  it('raised wings stand over the back, lowered ones hang under it', () => {
    const tip = (raised: number) => wingOf({ turn: 0, nose: 0 }, 1, raised).matrix[1]
    expect(tip(80)).toBeLessThan(-0.5)
    expect(tip(-40)).toBeGreaterThan(0.5)
  })
})
