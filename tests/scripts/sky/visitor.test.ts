import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PLACES } from '../../../src/scripts/sky/places.ts'
import type { Place } from '../../../src/scripts/sky/astronomy.ts'
import { skyAt } from '../../../src/scripts/sky/astronomy.ts'
import { eveningShare } from '../../../src/scripts/sky/looks.ts'
import { dayOf, openSky, sunTurn } from '../../../src/scripts/sky/visitor.ts'

const ZAGREB: Place = [46, 16]
const MINUTE = 60_000

describe("the visitor's day", () => {
  // the civil twilight of the U.S. Naval Observatory: https://aa.usno.navy.mil/data/api
  it.each<[string, Place, string, string]>([
    ['Zagreb in winter', ZAGREB, '2026-12-31T06:03Z', '2026-12-31T15:55Z'],
    ['Zagreb in summer', ZAGREB, '2026-06-21T02:27Z', '2026-06-21T19:29Z'],
    ['New York', [41, -74], '2026-03-20T10:32Z', '2026-03-20T23:36Z'],
    ['Sydney', [-34, 151], '2026-12-30T18:18Z', '2026-12-31T09:39Z'],
    ['Quito', [0, -79], '2026-09-01T10:52Z', '2026-09-01T23:40Z'],
  ])('begins with the first light and ends with the last: %s', (_, place, rises, sets) => {
    const [rise, set] = [Date.parse(rises), Date.parse(sets)]
    expect(dayOf(rise - 3 * MINUTE, place).isLight).toBe(false)
    expect(dayOf(rise + 3 * MINUTE, place).isLight).toBe(true)
    expect(dayOf(set - 3 * MINUTE, place).isLight).toBe(true)
    expect(dayOf(set + 3 * MINUTE, place).isLight).toBe(false)
    // the forest's sun rises at 6 and sets at 18, at the same moments
    expect(dayOf(rise, place).hour).toBeCloseTo(6, 1)
    expect(dayOf(set, place).hour).toBeCloseTo(18, 1)
  })

  it('is right in Zagreb for a computer that is set to the zone of Berlin', () => {
    const berlin: Place = [53, 13]
    // in Zagreb the sun rises at 06:38 and sets at 15:20, and it is dark from 15:55
    for (const [clock, isLight] of [
      ['06:45', true],
      ['07:10', true],
      ['15:20', true],
      ['16:00', false],
    ] as const) {
      expect(dayOf(Date.parse(`2026-12-31T${clock}Z`), berlin).isLight, clock).toBe(isLight)
    }
  })

  it('has no night where it stays light, and no day where it stays dark', () => {
    const north: Place = [78, 16] // Longyearbyen
    for (let hour = 0; hour < 24; hour += 1) {
      const later = hour * 60 * MINUTE + 7 * MINUTE
      expect(dayOf(Date.parse('2026-06-21T00:00Z') + later, north).isLight).toBe(true)
      expect(dayOf(Date.parse('2026-12-31T00:00Z') + later, north).isLight).toBe(false)
    }
  })

  it.each(['03:00', '09:00', '14:00', '22:00'])(
    'finds the moment of an hour in the forest again: %s',
    (clock) => {
      const time = Date.parse(`2026-12-31T${clock}Z`)
      const { hour, timeAt } = dayOf(time, ZAGREB)
      expect(Math.abs(timeAt(hour) - time)).toBeLessThan(MINUTE)
      expect(Math.abs(timeAt(hour + 24) - time - 1440 * MINUTE)).toBeLessThan(MINUTE)
    },
  )

  it.each([
    ['this morning', '2026-12-31T02:00Z', '2026-12-31T06:03Z'],
    ['this evening', '2026-12-31T12:00Z', '2026-12-31T15:55Z'],
    ['tomorrow morning', '2026-12-31T20:00Z', '2027-01-01T06:03Z'],
  ])('says when it turns next: %s', (_, now, next) => {
    const { turns } = dayOf(Date.parse(now), ZAGREB)
    expect(Math.abs(turns - Date.parse(next))).toBeLessThan(3 * MINUTE)
  })
})

describe('the head of the page', () => {
  /** What `openSky` leaves on `<html>` for an address. */
  const opened = (address: string) => {
    const [dataset, names]: [Record<string, string>, string[]] = [{}, []]
    vi.stubGlobal('document', {
      documentElement: { dataset, classList: { add: (...more: string[]) => names.push(...more) } },
    })
    vi.stubGlobal('location', { search: address })
    openSky(';Europe/Zagreb 46 16;', sunTurn, ['bay', 'river'])
    return { dataset, names }
  }
  beforeEach(() => {
    vi.stubEnv('TZ', 'Europe/Zagreb')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('shows the scene the address asks for, and by itself every one of them', () => {
    expect(opened('?scene=river').dataset.scene).toBe('river')
    const seen = Array.from({ length: 60 }, () => opened('?scene=nowhere').dataset.scene)
    expect(new Set(seen)).toEqual(new Set(['bay', 'river']))
  })

  it('asks for the painting that the page will show, all through a day', () => {
    const lights = new Set<string>()
    for (let minute = 0; minute < 1440; minute += 10) {
      const time = Date.parse('2026-03-20T00:00Z') + minute * MINUTE
      const { names } = opened(`?at=${new Date(time).toISOString()}`)
      const { isLight } = dayOf(time, ZAGREB)
      const share = eveningShare(skyAt(time, ZAGREB))
      const light = isLight ? names[1] : 'dark'
      expect(names).toHaveLength(2)
      // the evening alone only where nothing of the day shows, and the day wherever half of it does
      if (light === 'low') {
        expect(share, new Date(time).toISOString()).toBe(1)
      } else if (isLight) {
        expect(light).toBe('dawn')
        expect(share, new Date(time).toISOString()).toBeLessThanOrEqual(1)
        lights.add(share < 1 ? 'day' : 'edge')
      } else {
        expect(names[1]).toBe('dusk')
      }
      lights.add(light ?? '')
    }
    expect([...lights].sort()).toEqual(expect.arrayContaining(['dark', 'dawn', 'day', 'low']))
  })
})

it('knows where every time zone is that a browser can name', () => {
  const zones = Intl.supportedValuesOf('timeZone')
  expect(zones.length).toBeGreaterThan(400)
  expect(zones.filter((zone) => !PLACES.includes(`;${zone} `))).toEqual([])
  expect(PLACES).toContain(';Europe/Zagreb 46 16;')
})
