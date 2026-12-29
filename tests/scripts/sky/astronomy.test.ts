import { describe, expect, it } from 'vitest'
import { skyAt } from '../../../src/scripts/sky/astronomy.ts'

const at = (day: string, hour: number) => skyAt(Date.parse(day), hour)

describe('the sun over a forest three degrees south of the equator', () => {
  it.each(['2026-03-20T14:46Z', '2026-09-23T00:05Z'])(
    'rises at six and sets at six when day and night are equally long: %s',
    (equinox) => {
      expect(at(equinox, 6).sun.height).toBeCloseTo(0, 0)
      expect(at(equinox, 18).sun.height).toBeCloseTo(0, 0)
      expect(at(equinox, 6.5).sun.height).toBeGreaterThan(5)
      expect(at(equinox, 18.5).sun.height).toBeLessThan(-5)
      // 90 degrees less its distance from the equator
      expect(at(equinox, 12).sun.height).toBeCloseTo(87, 0)
    },
  )

  // the axis of the earth leans by 23.4 degrees
  it.each([
    ['2026-06-21T08:24Z', 90 - 3 - 23.4],
    ['2026-12-21T20:50Z', 90 + 3 - 23.4],
  ])('stands lower at noon on the longest and the shortest day: %s', (solstice, height) => {
    expect(at(solstice, 12).sun.height).toBeCloseTo(height, 0)
  })

  it('rises in the left of the picture, which looks to the east, and sets behind it', () => {
    const [morning, evening] = [at('2026-03-20T14:46Z', 6.2).sun, at('2026-03-20T14:46Z', 17.8).sun]
    expect(morning.ahead).toBe(true)
    // one degree is one percent of the width; the middle looks 25 degrees south of east
    expect(morning.x).toBeCloseTo(25, 0)
    expect(evening.ahead).toBe(false)
  })

  it('leaves the view over the north in June, an hour before noon', () => {
    const ahead = [11, 11.2, 12].map((hour) => at('2026-06-21T12:00Z', hour).sun.ahead)
    expect(ahead).toEqual([true, false, false])
  })
})

describe('the moon', () => {
  // the moments of eclipses: only a new moon covers the sun, only a full moon stands in the shadow of the earth
  it.each(['2026-02-17T12:12Z', '2026-08-12T17:46Z'])(
    'is new when it covers the sun: %s',
    (day) => {
      const { lit, sun, moon } = at(day, 12)
      expect(lit).toBeLessThan(0.01)
      expect(Math.abs(moon.height - sun.height)).toBeLessThan(2.5)
    },
  )

  it.each(['2026-03-03T11:34Z', '2026-08-28T04:13Z'])(
    'is full in the shadow of the earth, and rises when the sun sets: %s',
    (day) => {
      expect(at(day, 12).lit).toBeGreaterThan(0.99)
      expect(Math.abs(at(day, 18).moon.height)).toBeLessThan(3)
      expect(at(day, 0).moon.height).toBeGreaterThan(60)
    },
  )

  it.each([
    ['2026-08-06T02:21Z', 1],
    ['2026-08-20T02:46Z', 23],
  ])(
    'is half lit between them, on the side of the sun, which is under the forest: %s',
    (day, hour) => {
      const { lit, moon, moonTurn } = at(day, hour)
      expect(lit).toBeCloseTo(0.5, 1)
      expect(moon.height).toBeGreaterThan(5)
      // 90 degrees is straight down
      expect(Math.abs(moonTurn - 90)).toBeLessThan(20)
    },
  )

  // NASA JPL Horizons, from the ground at 3 degrees south, without the bending of the air: azimuth and height
  it.each([
    ['2026-01-06T00:05Z', 23.99, 60.59, 48.43],
    ['2026-08-09T03:40Z', 3.574, 60.43, 11.17],
    ['2027-10-03T10:40Z', 10.848, 115.53, 29.96],
  ])('stands where NASA says: %s', (day, hour, azimuth, height) => {
    const { moon } = at(day, hour)
    // the middle of the picture, at 50 percent, looks to 115 degrees
    expect(Math.abs(moon.x - (azimuth - 65))).toBeLessThan(0.13)
    expect(Math.abs(moon.height - height)).toBeLessThan(0.13)
  })

  it('is drawn larger when it is nearer', () => {
    expect(at('2026-12-24T08:00Z', 0).moonSize).toBeGreaterThan(1.04)
    expect(at('2026-01-13T20:00Z', 0).moonSize).toBeLessThan(0.96)
  })
})
