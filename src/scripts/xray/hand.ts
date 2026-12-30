// What a hand draws on the blueprint: lines, arrows and words, always the same ones in the same place.
import { markup } from '../markup.ts'
import type { Point } from '../sloth/types.ts'

export const DEGREE = Math.PI / 180

/** The numbers from one to another, `by` apart. */
export const steps = (from: number, to: number, by: number) =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by)

const tenth = (value: number) => Math.round(value * 10) / 10

const written = ([x, y]: Point) => markup`${tenth(x)} ${tenth(y)}`

/** A line through some points, as an SVG path. */
export const through = (points: readonly Point[]) => `M${points.map(written).join('L')}`

/** Between -0.5 and 0.5, and for one seed always the same. */
export const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 3.7) * 43_758.5453
  return value - Math.floor(value) - 0.5
}

/** A line with a little bow, and never quite where a ruler would put it. */
export const stroke = ([x1, y1]: Point, [x2, y2]: Point, seed: number, bow = 0.16) => {
  const [dx, dy] = [x2 - x1, y2 - y1]
  const bent = bow + noise(seed) * Math.min(0.12, Math.abs(bow) * 0.8)
  const near = written([x1 + dx * 0.3 - dy * bent, y1 + dy * 0.3 + dx * bent])
  const far = written([x1 + dx * 0.72 - dy * bent * 0.8, y1 + dy * 0.72 + dx * bent * 0.8])
  return `M${written([x1, y1])}C${near} ${far} ${written([x2, y2])}`
}

/** The same with two short lines at its end. */
export const arrow = (from: Point, to: Point, seed: number, bow = 0.16) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const angle = Math.atan2(dy * 0.28 - dx * bow * 0.8, dx * 0.28 + dy * bow * 0.8)
  const barb = (turn: number, long: number) =>
    through([[to[0] - long * Math.cos(angle + turn), to[1] - long * Math.sin(angle + turn)], to])
  return (
    stroke(from, to, seed, bow) +
    barb(0.48 + noise(seed + 1) * 0.2, 13) +
    barb(-0.5 + noise(seed + 2) * 0.2, 12)
  )
}

export type Anchor = 'start' | 'middle' | 'end'

export const word = ([x, y]: Point, text: string, anchor: Anchor = 'middle', kind = '') =>
  markup`<text x="${tenth(x)}" y="${tenth(y)}" text-anchor="${anchor}" class="${kind}">${text}</text>`

export const dot = ([x, y]: Point, radius: number, kind = 'ink') =>
  markup`<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${tenth(radius)}" class="${kind}"/>`

export const line = (path: string, kind = '') => `<path d="${path}" class="${kind}"/>`
