import { expect, it } from 'vitest'
import { coverAt } from '../../../src/scripts/sky/weather.ts'

const HOUR = 3_600_000
const START = Date.parse('2026-01-01T00:00Z')
const year = Array.from({ length: 365 * 24 }, (_, i) => coverAt(START + i * HOUR))

it('has clear days and cloudy ones, and nothing beyond', () => {
  expect(Math.min(...year)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...year)).toBeLessThanOrEqual(1)
  expect(year.filter((cover) => cover < 0.25).length).toBeGreaterThan(500)
  expect(year.filter((cover) => cover > 0.7).length).toBeGreaterThan(500)
})

it('changes slowly, and is the same whenever one looks at a moment again', () => {
  for (const [i, cover] of year.entries()) {
    expect(Math.abs(cover - (year[i - 1] ?? cover))).toBeLessThan(0.2)
  }
  expect(coverAt(START + 5 * HOUR)).toBe(year[5])
})
