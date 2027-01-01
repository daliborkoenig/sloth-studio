import { describe, expect, it } from 'vitest'
import { skyAt } from '../../../src/scripts/sky/astronomy.ts'
import { STAR_PLACES } from '../../../src/scripts/sky/star-places.ts'
import { readStars } from '../../../src/scripts/sky/stars.ts'
import { dome, turnAt } from '../../../src/scripts/xray/dome.ts'
import { fromAbove } from '../../../src/scripts/xray/moon.ts'

const stars = readStars(STAR_PLACES)
const at = (time: string) => skyAt(Date.parse(time), [46, 16])

describe('the dome of the sky', () => {
  const sunIn = (drawing: string): [number, number] => {
    const [, x = '', y = ''] = /translate\(([\d.-]+) ([\d.-]+)\)" class="grab"/.exec(drawing) ?? []
    return [Number(x), Number(y)]
  }

  it.each(['01:00', '06:30', '11:00', '16:00', '22:00'])(
    'finds the time again where it has drawn the sun: %s',
    (clock) => {
      const seen = at(`2026-12-30T${clock}Z`)
      expect(Math.abs(turnAt(seen, sunIn(dome(seen, stars, 1, []))) - seen.sunTurn)).toBeLessThan(2)
    },
  )

  it('says how high sun and moon stand, or how deep', () => {
    expect(dome(at('2026-12-30T11:00Z'), stars, 1, [])).toMatch(/sun, \d+° up/)
    expect(dome(at('2026-12-30T23:00Z'), stars, 1, [])).toMatch(/sun, \d+° down/)
  })

  it("writes the visitor's own times on the way of the sun", () => {
    const drawing = dome(at('2026-12-30T11:00Z'), stars, 1, [
      [-90, '6:00'],
      [180, '0:00'],
    ])
    expect(drawing).toContain('>6:00<')
    expect(drawing).toContain('>0:00<')
  })

  it('draws the way of the sun over the forest in one line', () => {
    const drawing = dome(at('2026-12-30T11:00Z'), stars, 1, [])
    expect(/<path d="([^"]+)" class="strong"/.exec(drawing)?.[1]?.match(/M/g)).toHaveLength(1)
  })
})

describe('sun, earth and moon from above', () => {
  // two days with a half moon: https://aa.usno.navy.mil/data/MoonPhases
  it.each([
    ['grows', '2026-08-20T02:46Z', 'start'],
    ['shrinks', '2026-08-06T02:21Z', 'start'],
  ])('shows half of its face lit while it %s', (_, day) => {
    expect(fromAbove(at(day))).toMatch(/>(?:49|50|51) % lit</)
  })
})
