import { describe, expect, it } from 'vitest'
import { skyAt, type Place } from '../../../src/scripts/sky/astronomy.ts'

const PLACES = { Zagreb: [46, 16], Sydney: [-34, 151], Quito: [0, -79] } as const satisfies Record<
  string,
  Place
>
const at = (time: string, place: keyof typeof PLACES = 'Zagreb') =>
  skyAt(Date.parse(time), PLACES[place])

type Where = readonly [azimuth: number, height: number]

/** How far apart two places in the sky are, in degrees. */
const apart = ([a, b]: Where, [c, d]: Where) => {
  const degree = Math.PI / 180
  const [cos, sin] = [
    Math.cos(b * degree) * Math.cos(d * degree) * Math.cos((a - c) * degree),
    Math.sin(b * degree) * Math.sin(d * degree),
  ]
  return Math.acos(Math.min(1, cos + sin)) / degree
}

// NASA JPL Horizons, from the ground, without the bending of the air
describe('stands where NASA says', () => {
  it.each<[string, keyof typeof PLACES, string, Where]>([
    ['a winter morning', 'Zagreb', '2026-12-31T09:00Z', [151.695, 15.834]],
    ['a summer evening', 'Zagreb', '2026-06-21T18:00Z', [297.134, 6.627]],
    ['south of the equator', 'Sydney', '2026-12-31T21:00Z', [102.048, 24.775]],
    ['on the equator', 'Quito', '2026-09-01T14:00Z', [79.273, 40.503]],
    ['300 years ago', 'Zagreb', '1700-03-21T10:00Z', [158.355, 42.242]],
    ['in 200 years', 'Zagreb', '2200-03-21T10:00Z', [158.47, 42.191]],
  ])('the sun: %s', (_, place, time, where) => {
    const { sun, view } = at(time, place)
    expect(apart([sun.x + view, sun.height], where)).toBeLessThan(0.05)
  })

  it.each<[string, keyof typeof PLACES, string, Where]>([
    ['a winter night', 'Zagreb', '2026-12-31T02:00Z', [131.311, 21.294]],
    ['a summer night', 'Zagreb', '2026-06-28T22:00Z', [178.36, 15.125]],
    ['under the horizon', 'Sydney', '2026-10-03T10:40Z', [88.494, -52.916]],
    ['300 years ago', 'Zagreb', '1700-03-21T10:00Z', [147.092, 39.982]],
    ['in 200 years', 'Zagreb', '2200-03-21T10:00Z', [83.219, 18.503]],
  ])('the moon: %s', (_, place, time, where) => {
    const { moon, view } = at(time, place)
    expect(apart([moon.x + view, moon.height], where)).toBeLessThan(0.3)
  })
})

describe('the way of the sun in the picture', () => {
  it('goes from left to right north of the sun, highest in the middle', () => {
    const [morning, noon, evening] = ['07:00', '10:59', '15:00'].map(
      (clock) => at(`2026-12-31T${clock}Z`).sun,
    )
    expect(morning?.x).toBeLessThan(-45)
    expect(Math.abs(noon?.x ?? 90)).toBeLessThan(1)
    expect(evening?.x).toBeGreaterThan(45)
    expect(noon?.height).toBeGreaterThan(morning?.height ?? 90)
    expect(noon?.height).toBeGreaterThan(evening?.height ?? 90)
  })

  it('goes from right to left south of it, as it does there', () => {
    const [morning, evening] = ['2026-06-20T22:00Z', '2026-06-21T06:00Z'].map(
      (time) => at(time, 'Sydney').sun.x,
    )
    expect(morning).toBeGreaterThan(30)
    expect(evening).toBeLessThan(-30)
  })

  it('stands high in summer and low in winter', () => {
    // 90 degrees less the latitude, and 23.4 more or less
    expect(at('2026-06-21T10:58Z').sun.height).toBeCloseTo(90 - 46 + 23.4, 0)
    expect(at('2026-12-21T10:54Z').sun.height).toBeCloseTo(90 - 46 - 23.4, 0)
  })

  it('sends its light from the side it is on', () => {
    expect(at('2026-12-31T08:00Z').sun.falls[0]).toBeLessThan(-0.3)
    expect(at('2026-12-31T14:00Z').sun.falls[0]).toBeGreaterThan(0.3)
  })
})

describe('the moon', () => {
  // the moments of eclipses: only a new moon covers the sun, only a full moon stands in the shadow of the earth
  it.each(['2026-02-17T12:12Z', '2026-08-12T17:46Z'])(
    'is new when it covers the sun: %s',
    (time) => {
      expect(at(time).lit).toBeLessThan(0.01)
    },
  )

  it.each(['2026-03-03T11:34Z', '2026-08-28T04:13Z'])(
    'is full in the shadow of the earth: %s',
    (time) => {
      expect(at(time).lit).toBeGreaterThan(0.99)
    },
  )

  it.each([
    ['2026-08-06T02:21Z', false],
    ['2026-08-20T02:46Z', true],
  ])('is half lit between them, and shrinks or grows: %s', (time, grows) => {
    const seen = at(time)
    expect(seen.lit).toBeCloseTo(0.5, 1)
    expect(seen.grows).toBe(grows)
  })

  it('turns its lit side to the sun', () => {
    // after sunset the growing moon stands left of the sun, which is down on the right
    const { moon, sun, moonTurn } = at('2026-12-15T17:30Z')
    expect(moon.x).toBeLessThan(sun.x)
    expect(moonTurn).toBeGreaterThan(0)
    expect(moonTurn).toBeLessThan(90)
  })

  it('is drawn larger when it is nearer', () => {
    expect(at('2026-12-24T08:00Z').moonSize).toBeGreaterThan(1.04)
    expect(at('2026-01-13T20:00Z').moonSize).toBeLessThan(0.96)
  })
})
