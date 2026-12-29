import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMood } from '../../../src/scripts/sloth/moods.ts'
import { REST } from '../../../src/scripts/sloth/poses.ts'

/** A sloth who looks to the right, on a clock of sixty pictures a second that starts at zero. */
const sloth = ({ sleeps = true } = {}) => {
  const mood = createMood({ born: 0, sleeps, looksAt: () => [0.9, 0] })
  let now = 0
  let touched = 0
  let seen = { pose: REST, asleep: false }
  return {
    /** Lets him live until a second of the clock. */
    until: (second: number) => {
      while (now < second * 1000) {
        now += 1000 / 60
        seen = mood.live(seen.pose, { now, step: 1 / 60, rest: now - touched })
      }
      return seen
    },
    move: () => {
      touched = now
    },
    click: () => {
      mood.laugh(now)
    },
  }
}

describe('the moods of a sloth nobody disturbs', () => {
  // he blinks at a random moment: here always as late as he can
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(1)
    return () => {
      vi.restoreAllMocks()
    }
  })

  it('looks around with open eyes', () => {
    const { pose, asleep } = sloth().until(2)
    expect(asleep).toBe(false)
    expect(pose.open).toBeGreaterThan(0.95)
    expect(pose.x).toBeGreaterThan(0.8)
  })

  it('blinks', () => {
    const him = sloth()
    expect(him.until(2.4).pose.open).toBeGreaterThan(0.95)
    expect(him.until(2.65).pose.open).toBeLessThan(0.5)
    expect(him.until(3.2).pose.open).toBeGreaterThan(0.95)
  })

  it('yawns once before he sleeps', () => {
    const him = sloth()
    expect(him.until(6.9).pose.mouth.open).toBeLessThan(0.01)
    const { pose, asleep } = him.until(8.2)
    expect(asleep).toBe(false)
    expect(pose.mouth.open).toBeGreaterThan(0.8)
    expect(pose.open).toBeLessThan(0.15)
    expect(him.until(9.5)).toMatchObject({ asleep: false })
    expect(him.until(9.7)).toMatchObject({ asleep: true })
    for (let second = 11; second < 40; second += 0.5) {
      expect(him.until(second).pose.mouth.open).toBeLessThan(0.2)
    }
  })

  it('sleeps without a smile and with closed eyes', () => {
    const { pose, asleep } = sloth().until(15)
    expect(asleep).toBe(true)
    expect(pose.open).toBeLessThan(0.05)
    // the corners of a smile are higher than its middle
    expect(pose.mouth.corners).toBeGreaterThan(0)
    expect(pose.happy).toBe(0)
  })

  it('wakes on movement', () => {
    const him = sloth()
    expect(him.until(15).asleep).toBe(true)
    him.move()
    expect(him.until(15.1).asleep).toBe(false)
    expect(him.until(17).pose.open).toBeGreaterThan(0.95)
  })

  it('laughs for 1.7 s after a click, asleep or not', () => {
    const him = sloth()
    him.until(15)
    him.click()
    expect(him.until(15.2)).toMatchObject({ asleep: false, pose: { happy: 1 } })
    expect(him.until(16.6).pose.mouth.open).toBeGreaterThan(0.4)
    expect(him.until(16.65).pose.happy).toBe(1)
    expect(him.until(16.75).pose.happy).toBe(0)
    expect(him.until(18).pose.mouth.open).toBeLessThan(0.01)
  })

  it('stays awake where he has something to do', () => {
    const him = sloth({ sleeps: false })
    for (let second = 1; second < 20; second += 0.5) {
      const { pose, asleep } = him.until(second)
      expect(asleep).toBe(false)
      expect(pose.mouth.open).toBeLessThan(0.01)
    }
  })
})
