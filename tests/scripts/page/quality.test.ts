import { describe, expect, it } from 'vitest'
import { watchSpeed } from '../../../src/scripts/page/quality.ts'

/** What is decided while pictures come so many milliseconds apart, and when. */
const watch = (gap: number, { born = 0, seconds = 30 } = {}) => {
  const watcher = watchSpeed(born)
  const decided: { second: number; verdict: number | 'pause' }[] = []
  for (let now = gap; now < seconds * 1000; now += gap) {
    const verdict = watcher(born + now, born + now - gap)
    if (verdict !== undefined) {
      decided.push({ second: now / 1000, verdict })
    }
  }
  return decided
}

describe('the watch over a slow computer', () => {
  it('leaves a computer alone that keeps up', () => {
    expect(watch(1000 / 60)).toEqual([])
    expect(watch(39)).toEqual([])
  })

  it('makes the picture coarser twice, and no more while that is enough', () => {
    expect(watch(60).map(({ verdict }) => verdict)).toEqual([0.7, 0.5])
  })

  it('pauses only when the coarsest picture stutters too', () => {
    expect(
      watch(150)
        .slice(0, 3)
        .map(({ verdict }) => verdict),
    ).toEqual([0.7, 0.5, 'pause'])
  })

  // the last picture before 2.5 seconds, and then twice 0.7 seconds, each to the end of a picture
  it.each([0, 7000])(
    'does not judge the first seconds, when everything loads, and then judges twice: born at %i',
    (born) => {
      expect(watch(60, { born })[0]?.second).toBeCloseTo(2.46 + 2 * 0.72, 6)
    },
  )

  it('waits for four pictures before it judges', () => {
    expect(watch(300)[0]?.second).toBeCloseTo(2.4 + 2 * 4 * 0.3, 6)
  })

  it('does not take a long gap for a slow computer', () => {
    expect(watch(1600)).toEqual([])
  })

  it('does not add up stutters with a break between them, as after each look at another tab', () => {
    const watcher = watchSpeed(0)
    const look = [...Array.from({ length: 13 }, () => 60), ...Array.from({ length: 30 }, () => 16)]
    let now = 5000
    const decided = Array.from({ length: 4 }, () => {
      now += 5000
      return [
        watcher(now, -Infinity),
        ...look.map((gap) => {
          now += gap
          return watcher(now, now - gap)
        }),
      ]
    }).flat()
    expect(decided.filter((verdict) => verdict !== undefined)).toEqual([])
  })

  it('forgives a stutter that does not last', () => {
    const watcher = watchSpeed(0)
    const [slow, quick] = [
      Array.from({ length: 12 }, () => 60),
      Array.from({ length: 44 }, () => 16),
    ]
    // it judges every 0.7 seconds: after the first seconds one stretch is slow, the next is not, and so on
    const start = Array.from({ length: 124 }, () => 20)
    const gaps = [...start, ...Array.from({ length: 10 }, () => [...slow, ...quick]).flat()]
    let now = 0
    const decided = gaps.map((gap) => {
      now += gap
      return watcher(now, now - gap)
    })
    expect(decided.filter((verdict) => verdict !== undefined)).toEqual([])
  })
})
