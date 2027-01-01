import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClock } from '../../../src/scripts/sky/clock.ts'
import type { Place } from '../../../src/scripts/sky/astronomy.ts'

const ZAGREB: Place = [46, 16]
const HOUR = 3_600_000

/** The page's clock in Zagreb on the shortest or the longest day: it is light 06:03 to 15:55 or 02:27 to 19:29 UTC. */
const clock = (time: string, address = '') => {
  vi.setSystemTime(new Date(time))
  return createClock(new URLSearchParams(address), ZAGREB)
}

describe('the clock of the sky', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    ['noon', '2026-12-31T11:00Z', false],
    ['an early evening in winter', '2026-12-31T16:10Z', true],
    ['a late evening in summer', '2026-06-21T18:40Z', false],
    ['early morning', '2026-12-31T03:00Z', true],
  ])('shows this moment when the visitor wants what is outside: %s', (_, time, night) => {
    const now = clock(time)
    expect(now.isDark()).toBe(night)
    expect(now.read(night)).toMatchObject({ time: Date.now(), night, dark: night })
  })

  it.each([
    ['the night at noon', '2026-12-31T11:00Z', true],
    ['the day at three in the morning', '2026-12-31T03:00Z', false],
    // twelve hours later it is light as well
    ['the night on a morning in summer', '2026-06-21T04:00Z', true],
  ])('shows the sky of half a day later when the visitor wants the other: %s', (_, time, night) => {
    const now = clock(time)
    const other = now.read(night)
    expect(other).toMatchObject({ night, dark: night })
    expect(other.time).toBeGreaterThan(Date.now())
    expect(other.time).toBeLessThan(Date.now() + 24 * HOUR)
  })

  it('brings day and night by itself when it runs fast, and the switch skips half a day', () => {
    const fast = clock('2026-12-31T13:00Z', 'speed=3600') // an hour a second
    expect(fast.read(true)).toMatchObject({ night: false })
    fast.run(3)
    const evening = fast.read(false)
    expect(evening).toMatchObject({ time: Date.now() + 3 * HOUR, night: true })
    fast.skipHalfDay()
    const morning = fast.read(true)
    expect(morning).toMatchObject({ night: false, dark: false })
    expect(morning.time).toBeGreaterThan(evening.time)
  })

  it('holds another time of the same day, whatever the visitor sees, and lets it go again', () => {
    const now = clock('2026-12-31T21:00Z')
    const date = new Date()
    // the page stays as light or as dark as the visitor wants it
    now.hold(12 * 60)
    expect(now.read(true)).toMatchObject({ time: date.setHours(12, 0, 0, 0), night: true })
    now.hold(0)
    expect(now.read(true)).toMatchObject({ time: date.setHours(0, 0, 0, 0), night: true })
    now.hold(undefined)
    expect(now.read(true)).toMatchObject({ time: Date.now(), dark: true })
  })

  it('goes on by itself only when it does not run fast', () => {
    const usual = clock('2026-06-21T07:00Z')
    const fast = clock('2026-06-21T07:00Z', 'speed=3600')
    const before = Date.now()
    vi.advanceTimersByTime(HOUR)
    expect(usual.read(false).time).toBe(before + HOUR)
    expect(fast.read(false).time).toBe(before)
  })
})
