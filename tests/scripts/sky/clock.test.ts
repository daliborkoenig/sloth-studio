import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClock } from '../../../src/scripts/sky/clock.ts'

const clock = (hour: number, address = '') => {
  vi.setSystemTime(new Date(2026, 5, 21, hour))
  return createClock(new URLSearchParams(address))
}

describe('the clock of the sky', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    ['noon', 12, false],
    ['early morning', 3, true],
    ['late evening', 21, true],
  ])('shows this moment when the visitor wants what is outside: %s', (_, hour, night) => {
    const now = clock(hour)
    expect(now.read(night)).toEqual({ time: Date.now(), hour, night, dark: night })
  })

  it('counts minutes and seconds', () => {
    vi.setSystemTime(new Date(2026, 5, 21, 9, 30, 36))
    expect(createClock(new URLSearchParams()).read(false).hour).toBeCloseTo(9.51, 6)
  })

  it.each([
    ['the night at noon', 12, true, 0],
    ['the day at three in the morning', 3, false, 15],
  ])(
    'shows the sky of twelve hours later when the visitor wants the other: %s',
    (_, hour, night, then) => {
      const now = clock(hour)
      expect(now.read(night)).toEqual({
        time: Date.now() + 12 * 3_600_000,
        hour: then,
        night,
        dark: night,
      })
    },
  )

  it('brings day and night by itself when it runs fast, and the switch skips half a day', () => {
    const fast = clock(16, 'speed=3600') // an hour a second
    expect(fast.read(true)).toMatchObject({ hour: 16, night: false })
    fast.run(3)
    const evening = fast.read(false)
    expect(evening).toMatchObject({ hour: 19, night: true })
    fast.skipHalfDay()
    expect(fast.read(true)).toEqual({
      time: evening.time + 12 * 3_600_000,
      hour: 7,
      night: false,
      dark: false,
    })
  })

  it('holds another time of the same day, whatever the visitor sees, and lets it go again', () => {
    const now = clock(22)
    now.hold(12 * 60)
    // the page stays as light or as dark as the visitor wants it
    expect(now.read(true)).toEqual({
      time: new Date(2026, 5, 21, 12).getTime(),
      hour: 12,
      night: true,
      dark: false,
    })
    now.hold(0)
    expect(now.read(true)).toMatchObject({ time: new Date(2026, 5, 21).getTime(), dark: true })
    now.hold(undefined)
    expect(now.read(true)).toMatchObject({ hour: 22, dark: true })
  })

  it('goes on by itself only when it does not run fast', () => {
    const [usual, fast] = [clock(9), clock(9, 'speed=3600')]
    vi.advanceTimersByTime(3_600_000)
    expect(usual.read(false).hour).toBe(10)
    expect(fast.read(false).hour).toBe(9)
  })
})
