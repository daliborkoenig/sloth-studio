import { markup } from '../markup.ts'
import type { Mouth } from './types.ts'

export const MOUTHS = {
  smile: { width: 106, corners: -24, depth: 34, open: 0, round: 0 },
  calm: { width: 100, corners: -17, depth: 31, open: 0, round: 0 },
  sleep: { width: 40, corners: 3, depth: 13, open: 0, round: 0 },
  snore: { width: 26, corners: 5, depth: 8, open: 0.1, round: 1 },
  laugh: { width: 112, corners: -34, depth: 30, open: 1, round: 0 },
  yawn: { width: 44, corners: 5, depth: 8, open: 1, round: 1 },
} as const satisfies Record<string, Mouth>

/** A mouth between two others: 0 is the first, 1 the second. */
export const mix = (from: Mouth, to: Mouth, share: number): Mouth => {
  const between = (part: keyof Mouth) => from[part] + (to[part] - from[part]) * share
  return {
    width: between('width'),
    corners: between('corners'),
    depth: between('depth'),
    open: between('open'),
    round: between('round'),
  }
}

/** The line of the mouth and its dark inside, as SVG paths; a closed mouth has no inside. */
export const mouthPaths = ({ width: w, corners, depth: d, open, round }: Mouth) => {
  if (round > 0.5) {
    const [rx, ry] = [11 + open * 25, 7 + open * 37]
    const y = 8 + ry
    const hole = markup`M${-rx} ${y}A${rx} ${ry} 0 1 1 ${rx} ${y}A${rx} ${ry} 0 1 1 ${-rx} ${y}Z`
    return { bow: hole, open: hole }
  }
  const bow = markup`M${-w} ${corners}C${-w * 0.86} ${d * 1.05} ${-w * 0.3} ${d * 1.4} 0 0C${w * 0.3} ${d * 1.4} ${w * 0.86} ${d * 1.05} ${w} ${corners}`
  if (open < 0.06) {
    return { bow, open: '' }
  }
  const [x, y] = [w * 0.62, d * 0.78]
  const floor = y + 12 + open * 74
  return {
    bow,
    open: markup`M${-x} ${y}C${-x * 0.5} ${d * 1.15} ${-x * 0.2} ${d * 0.7} 0 ${d * 0.25}C${x * 0.2} ${d * 0.7} ${x * 0.5} ${d * 1.15} ${x} ${y}C${x * 0.95} ${floor} ${-x * 0.95} ${floor} ${-x} ${y}Z`,
  }
}
