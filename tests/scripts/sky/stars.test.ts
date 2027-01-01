import { describe, expect, it } from 'vitest'
import { above, placed, rise, skyAt, type Place } from '../../../src/scripts/sky/astronomy.ts'
import { STAR_PLACES } from '../../../src/scripts/sky/star-places.ts'
import { readStars, shadows, starsIn } from '../../../src/scripts/sky/stars.ts'

const stars = readStars(STAR_PLACES)
const ZAGREB: Place = [46, 16]
const seenAt = (time: string) => skyAt(Date.parse(time), ZAGREB)
/** The height of the brightest star, Sirius, over the horizon. */
const sirius = (time: string) => {
  const { starsTurn, latitude, view } = seenAt(time)
  return stars
    .slice(0, 1)
    .map((s) =>
      placed(above((starsTurn * Math.PI) / 180 - s.ascension, s.declination, latitude), view),
    )
    .at(0)?.height
}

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
    const at = { x: -20, height: 10 }
    const place = 'calc(-20*var(--degree)) calc(-0.292*var(--up))'
    expect(shadows([{ ...at, magnitude: 1 }])).toBe(`${place} 2px 0.6px rgb(255 255 255/1)`)
    expect(shadows([{ ...at, magnitude: 4 }])).toBe(`${place} 0px 0px rgb(255 255 255/0.4)`)
  })

  // it stands highest at 90 degrees less the latitude, and 16.7 less, because it is south of the equator
  it('turn with the season: Sirius stands high at midnight in January and is down in July', () => {
    expect(sirius('2027-01-01T23:00Z')).toBeCloseTo(90 - 46 - 16.7, 0)
    expect(sirius('2027-07-01T23:00Z')).toBeLessThan(-40)
  })

  it('are only those over the horizon and before the visitor', () => {
    // a star on every degree of the sky
    const everywhere = Array.from({ length: 360 * 179 }, (_, i) => ({
      ascension: ((i % 360) * Math.PI) / 180,
      declination: ((Math.floor(i / 360) - 89) * Math.PI) / 180,
      magnitude: 1,
    }))
    const shown = starsIn(everywhere, { starsTurn: 0, latitude: 46, view: 180 })
    const heights = shown.map(({ height }) => height)
    expect(Math.min(...heights)).toBeGreaterThan(0)
    expect(Math.min(...heights)).toBeLessThan(1)
    expect(Math.max(...heights)).toBeGreaterThan(89)
  })

  it('reach the right edge of a wide window, where the view has gone once around', () => {
    // hero.css: the middle is at 35 of 100, and a degree is 0.22 wide
    const right = starsIn(stars, { starsTurn: 40, latitude: 46, view: 180 })
      .map(({ x }) => 35 + x * 0.22)
      .filter((at) => at > 80)
    expect(right.length).toBeGreaterThan(60)
    expect(Math.max(...right)).toBeGreaterThan(99)
  })

  it('reach the top of the window, over the highest point of the sky', () => {
    // hero.css: the window ends at 1 / 0.94 of the way up
    const high = starsIn(stars, { starsTurn: 40, latitude: 46, view: 180 })
      .map(({ height }) => 0.94 * rise(height))
      .filter((up) => up > 0.9)
    expect(high.length).toBeGreaterThan(30)
    expect(Math.max(...high)).toBeGreaterThan(0.98)
  })

  it('make no line of faint dots under the top of the window', () => {
    const high = starsIn(stars, { starsTurn: 40, latitude: 46, view: 180 }).filter(
      ({ height }) => height > 75 && height < 105,
    )
    expect(high.length).toBeGreaterThan(0)
    expect(Math.max(...high.map(({ magnitude }) => magnitude))).toBeLessThan(2.4)
  })

  it('fill the sky at every hour of the year', () => {
    for (let starsTurn = 0; starsTurn < 360; starsTurn += 5) {
      const shown = starsIn(stars, { starsTurn, latitude: 46, view: 180 }).length
      expect(shown).toBeGreaterThan(400)
      expect(shown).toBeLessThan(1200)
    }
  })
})
