import { describe, expect, it } from 'vitest'
import { above, painted, skyAt } from '../../../src/scripts/sky/astronomy.ts'
import { STAR_PLACES } from '../../../src/scripts/sky/star-places.ts'
import { readStars, shadows, starsIn } from '../../../src/scripts/sky/stars.ts'

const stars = readStars(STAR_PLACES)
const turnAt = (day: string, hour: number) => skyAt(Date.parse(day), hour).starsTurn
/** The height of the brightest star, Sirius, over the horizon. */
const sirius = (day: string, hour: number) =>
  stars
    .slice(0, 1)
    .map((s) => painted(above((turnAt(day, hour) * Math.PI) / 180 - s.ascension, s.declination)))
    .at(0)?.height

describe('the stars', () => {
  it('are the 1,630 brightest, Sirius first', () => {
    expect(stars).toHaveLength(1630)
    expect(stars.at(0)?.magnitude).toBeCloseTo(-1.5, 0)
  })

  // the catalogue's places of 2000, turned to 2027
  it.each([
    ['Sirius', 0, 101.58, -16.75],
    ['Vega', 4, 279.46, 38.81],
    ['Rigel', 6, 78.96, -8.17],
  ])('stand where they are: %s', (_, place, ascension, declination) => {
    const star = stars[place]
    expect(Math.abs(((star?.ascension ?? 0) * 180) / Math.PI - ascension)).toBeLessThan(0.1)
    expect(Math.abs(((star?.declination ?? 0) * 180) / Math.PI - declination)).toBeLessThan(0.1)
  })

  it('are drawn at their place, the bright ones larger and brighter', () => {
    // half-way down the painting, which is 100 wide and 56.4706 high
    const at = { x: 50, y: 50, height: 10 }
    expect(shadows([{ ...at, magnitude: 1 }])).toBe('50em 28.2353em 0 0.08em rgb(255 255 255/0.98)')
    expect(shadows([{ ...at, magnitude: 4 }])).toBe('50em 28.2353em 0 0em rgb(255 255 255/0.47)')
  })

  it('turn with the season: Sirius stands high at midnight in January and under the forest in July', () => {
    expect(sirius('2027-01-01T00:00Z', 0)).toBeGreaterThan(70)
    expect(sirius('2027-07-01T00:00Z', 0)).toBeLessThan(-60)
  })

  it('stand in the picture where they are in the sky: Sirius on an evening in January', () => {
    const [first] = starsIn(stars.slice(0, 1), turnAt('2027-01-01T00:00Z', 19))
    expect(first?.x).toBeCloseTo(41.5, 1)
    expect(first?.y).toBeCloseTo(4.7, 1)
    expect(first?.magnitude).toBe(stars[0]?.magnitude)
  })

  it('are drawn as far as the edges of the picture and the horizon, and a little beyond', () => {
    // a star on every degree of the sky
    const everywhere = Array.from({ length: 360 * 179 }, (_, i) => ({
      ascension: ((i % 360) * Math.PI) / 180,
      declination: ((Math.floor(i / 360) - 89) * Math.PI) / 180,
      magnitude: 1,
    }))
    const shown = starsIn(everywhere, 0)
    const [xs, ys] = [shown.map(({ x }) => x), shown.map(({ y }) => y)]
    for (const [found, edge] of [
      [Math.min(...xs), -4],
      [Math.max(...xs), 104],
      [Math.min(...ys), -4],
      [Math.max(...ys), 31],
    ] as const) {
      expect(Math.abs(found - edge)).toBeLessThan(1)
    }
  })

  it('fill the open sky at every hour of the year', () => {
    for (let turn = 0; turn < 360; turn += 5) {
      const shown = starsIn(stars, turn).length
      expect(shown).toBeGreaterThan(30)
      expect(shown).toBeLessThan(140)
    }
  })
})
