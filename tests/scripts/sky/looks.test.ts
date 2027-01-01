import { describe, expect, it } from 'vitest'
import { skyAt } from '../../../src/scripts/sky/astronomy.ts'
import {
  bodies,
  dayAir,
  eveningShare,
  lightOf,
  litPart,
  nightAir,
} from '../../../src/scripts/sky/looks.ts'

const at = (time: string) => skyAt(Date.parse(time), [46, 16])
const NONE = '#0000'

describe('the sky by night', () => {
  const moonless = at('2026-08-12T22:00Z') // the night after a new moon
  const rising = at('2026-08-28T19:00Z') // the evening after a full moon
  const high = at('2026-12-23T23:00Z') // a full moon in winter

  it('has its brightest stars, no glow and no light on him without a moon', () => {
    expect(moonless.moon.height).toBeLessThan(0)
    expect(bodies(moonless)['--so']).toBe(1)
    expect(nightAir(moonless)['--mc']).toMatch(/\/0\)$|^#0000$/)
    expect(nightAir(moonless)['--mf']).toMatch(/\/0\)$/)
    expect(lightOf(moonless, true).power).toBe(0)
  })

  it('pales beside a full moon, which lights him, the clouds and the mist before it', () => {
    expect(rising.moon.height).toBeGreaterThan(5)
    expect(bodies(rising)['--so']).toBeLessThan(0.3)
    expect(nightAir(rising)['--mc']).toMatch(/^rgb\(190 211 232\/0\.[3-7]/)
    expect(nightAir(rising).cloud).not.toBe(nightAir(moonless).cloud)
    expect(lightOf(rising, true).power).toBeCloseTo(0.55, 1)
  })

  it('has no glow in the mist when the moon stands high, only a paler mist', () => {
    expect(high.moon.height).toBeGreaterThan(40)
    expect(nightAir(high)['--mc']).toBe(NONE)
    expect(nightAir(high)['--mf']).toMatch(/\/0\.2\)$/)
  })
})

describe('the sky by day', () => {
  const morning = at('2026-03-20T05:30Z')
  const noon = at('2026-03-20T11:03Z')
  const evening = at('2026-03-20T16:35Z')

  it('is warm where the sun is while it is low, in the morning and in the evening', () => {
    for (const [seen, side] of [
      [morning, -1],
      [evening, 1],
    ] as const) {
      expect(dayAir(seen)['--mc']).toMatch(/^rgb\(255 1/)
      expect(Math.sign(dayAir(seen)['--lx'])).toBe(side)
      const { from, colour } = lightOf(seen, false)
      expect(Math.sign(from[0])).toBe(side)
      expect(colour[0] - colour[2]).toBeGreaterThan(0.4)
    }
  })

  it('is blue with white clouds at noon', () => {
    expect(dayAir(noon)['--blue']).toBeGreaterThan(0.8)
    expect(dayAir(noon).cloud).toBe('rgb(255 255 255/1)')
    expect(dayAir(morning)['--blue']).toBeLessThan(0.6)
  })

  it('is the evening only while the sun is low, and his light goes with it', () => {
    expect(eveningShare(noon)).toBe(0)
    expect(eveningShare(morning)).toBeGreaterThan(0)
    expect(eveningShare(morning)).toBeLessThan(1)
    expect(eveningShare(at('2026-03-20T17:00Z'))).toBe(1)
    expect(lightOf(noon, false).power).toBe(0.85)
    expect(lightOf(at('2026-03-20T17:30Z'), false).power).toBe(0)
  })
})

describe('the lit part of the moon', () => {
  /** Where the edges of its shadow cross the middle, from 0 on its left to 1 on its right. */
  const edges = (time: string) =>
    [...litPart(at(time)).matchAll(/1A([\d.]+) \.5 0 0 ([01])/g)].map(
      ([, wide, bows]) => 0.5 + Number(wide) * (bows === '1' ? -1 : 1),
    )

  it('ends in the middle of a half moon, softly in steps but not far from there', () => {
    const all = edges('2026-08-20T02:46Z')
    expect(all).toHaveLength(8)
    expect(all.every((edge, i) => i === 0 || edge > (all[i - 1] ?? 1))).toBe(true)
    // a wide soft edge makes a lemon of a moon that is nearly full
    expect(all[0]).toBeGreaterThan(0.44)
    expect(all[7]).toBeLessThan(0.56)
  })

  it('is nearly all of a full moon and nearly nothing of a new one', () => {
    expect(edges('2026-08-28T04:13Z')[0]).toBeLessThan(0.02)
    expect(edges('2026-08-12T17:46Z')[0]).toBeGreaterThan(0.98)
  })
})
