import { describe, expect, it } from 'vitest'
import { skyAt } from '../../../src/scripts/sky/astronomy.ts'
import { bodies, dayAir, dusk, lightOf, nightAir } from '../../../src/scripts/sky/looks.ts'

const at = (day: string, hour: number) => skyAt(Date.parse(day), hour)
const NONE = '#0000'

describe('the sky by night', () => {
  const moonless = at('2026-08-12T17:46Z', 23) // the evening of a new moon: it is under the forest
  const rising = at('2026-08-28T04:13Z', 19) // a full moon, low before the visitor
  const high = at('2026-08-28T04:13Z', 0)

  it('has its brightest stars, no glow and no light on him without a moon', () => {
    expect(moonless.moon.height).toBeLessThan(0)
    expect(bodies(moonless)['--so']).toBe(1)
    expect(nightAir(moonless)['--mc']).toMatch(/\/0\)$|^#0000$/)
    expect(nightAir(moonless)['--mf']).toMatch(/\/0\)$/)
    expect(lightOf(moonless, true).power).toBe(0)
  })

  it('gets no light from half a moon under the forest either', () => {
    const under = at('2026-08-06T02:21Z', 20)
    expect(under.moon.height).toBeLessThan(0)
    expect(under.lit).toBeCloseTo(0.5, 1)
    expect(bodies(under)['--so']).toBe(1)
    expect(nightAir(under)['--mf']).toMatch(/\/0\)$/)
    expect(lightOf(under, true).power).toBe(0)
  })

  it('pales beside a full moon, which lights him and the mist before it', () => {
    expect(bodies(rising)['--so']).toBe(0.25)
    expect(nightAir(rising)['--mc']).toMatch(/^rgb\(190 211 232\/0\.[3-7]/)
    expect(lightOf(rising, true).power).toBeCloseTo(0.55, 1)
  })

  it('has no glow in the mist when the moon stands high, only a paler mist', () => {
    expect(high.moon.height).toBeGreaterThan(40)
    expect(nightAir(high)['--mc']).toBe(NONE)
    expect(nightAir(high)['--mf']).toMatch(/\/0\.2\)$/)
  })
})

describe('the sky by day', () => {
  const [morning, noon, evening] = [6.3, 12, 17.7].map((hour) => at('2026-03-20T14:46Z', hour))

  it('has a warm horizon and warm light on him in the morning, before the visitor', () => {
    expect(morning && dayAir(morning)['--mc']).toMatch(/^rgb\(255 1/)
    expect(morning && dayAir(morning)['--cool']).toBe(0)
    const [red = 0, , blue = 0] = morning ? lightOf(morning, false).colour : []
    expect(red - blue).toBeGreaterThan(0.4)
  })

  it('has the glow in all of the mist in the evening, when the sun is behind the visitor', () => {
    expect(evening && dayAir(evening)['--mc']).toBe(NONE)
    expect(evening && dayAir(evening)['--mf']).toMatch(/^rgb\(255 /)
    expect(evening && dayAir(evening)['--cool']).toBe(0.7)
  })

  // the sun 4.5 degrees over the horizon: 0.775 of the way from 20 degrees down, 0.55 from 10
  it('mixes its colours by the height of the sun, in the morning and in the evening', () => {
    expect(morning && dayAir(morning)).toEqual({
      '--n': 0.16,
      '--hz': 'rgb(255 172 118/0.66)',
      '--cool': 0,
      '--lx': 25,
      '--mc': 'rgb(255 169 135/0.68)',
      '--mf': NONE,
    })
    expect(evening && dayAir(evening)).toEqual({
      '--n': 0.16,
      '--hz': 'rgb(238 150 178/0.46)',
      '--cool': 0.7,
      '--lx': 205,
      '--mc': NONE,
      '--mf': 'rgb(255 182 129/0.32)',
    })
    // the same light, from the other side
    const light = { power: 0.85, colour: [1, 0.77, 0.51] }
    expect(morning && lightOf(morning, false)).toEqual({ from: [-0.43, -0.08], ...light })
    expect(evening && lightOf(evening, false)).toEqual({ from: [0.42, -0.08], ...light })
  })

  it('is dark only while the sun is low, and his light goes with it', () => {
    expect(noon && dusk(noon)).toBe(0)
    expect(morning && dusk(morning)).toBeGreaterThan(0.1)
    expect(noon && lightOf(noon, false).power).toBe(0.85)
    expect(lightOf(at('2026-03-20T14:46Z', 18.5), false).power).toBe(0)
  })
})
