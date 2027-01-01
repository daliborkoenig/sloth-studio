// The drawings that move with him: his net, his pulls, his breath, and the light that falls on him.
import { markup } from '../markup.ts'
import { noise } from '../numbers.ts'
import { placeOf, type View } from '../sloth/bend.ts'
import type { Light, Point, Pose, Rig } from '../sloth/types.ts'
import { arrow, steps, through } from './hand.ts'

const ACROSS = steps(1430, 2370, 47)
const DOWN = steps(-30, 580, 47)

/** Where a place of his painting is on the first scene now. */
export const placeIn = (view: View, at: Point): Point => {
  const { x, y } = placeOf(view, at)
  return [x, y]
}

/** A net over his painting: it shows how he is bent. */
export const net = (view: View) => {
  const thread = (places: readonly Point[]) => through(places.map((at) => placeIn(view, at)))
  const long = steps(-30, 580, 23.5)
  const wide = steps(1430, 2370, 23.5)
  return [
    ...ACROSS.map((x) => thread(long.map((y) => [x, y]))),
    ...DOWN.map((y) => thread(wide.map((x) => [x, y]))),
  ].join('')
}

/** The soft shapes that pull him, each with its middle. */
export const pulls = ({ box, scale, moves }: View) =>
  moves
    .map(({ bell: [x, y, across, down], by }) => {
      const [toX, toY] = [box.x + (x + by[0]) * scale, box.y + (y + by[1]) * scale]
      return markup`<ellipse cx="${toX}" cy="${toY}" rx="${across * scale}" ry="${down * scale}"/><path d="M${toX - 6} ${toY}h12M${toX} ${toY - 6}v12"/>`
    })
    .join('')

/** From each of his eyes to what he looks at. A line leaves the edge of the eye and ends just before its goal. */
export const sight = (view: View, eyes: Rig['eyes'], [toX, toY]: Point) =>
  eyes
    .map(({ at, radius }) => {
      const [x, y] = placeIn(view, at)
      const far = Math.hypot(toX - x, toY - y)
      const [start, end] = [radius * 1.3 * view.scale, far - 14]
      const on = (way: number): Point => [x + ((toX - x) / far) * way, y + ((toY - y) / far) * way]
      return end > start ? through([on(start), on(end)]) : ''
    })
    .join('')

/** An arrow beside him, from the side the light comes from. */
export const ray = (view: View, { from: [right, below], power }: Light) => {
  if (power <= 0) {
    return ''
  }
  const [x, y] = placeIn(view, [2130, 190])
  const far = Math.hypot(right, below) || 1
  const [toX, toY] = [right / far, below / far]
  const tip: Point = [x + toX * 185 * view.scale, y + toY * 130 * view.scale]
  return arrow([tip[0] + toX * 74, tip[1] + toY * 74], tip, 40, 0.03)
}

/** A small net, pulled as his head is. */
export const cloth = ({ x, y, breath }: Pose) => {
  const pulled = ([atX, atY]: Point): Point => {
    const share = Math.exp(-(((atX - 90) / 30) ** 2 + ((atY - 38) / 19) ** 2) / 2)
    return [
      atX + x * 20 * share + noise(atX + atY * 3) * 0.8,
      atY + (y * 14 + breath * 3) * share + noise(atY + atX * 5) * 0.8,
    ]
  }
  return [
    ...steps(4, 176, 12.3).map((atX) => through(steps(4, 72, 6).map((atY) => pulled([atX, atY])))),
    ...steps(4, 72, 11.4).map((atY) => through(steps(4, 176, 8).map((atX) => pulled([atX, atY])))),
  ].join('')
}

/** His breath as a wave of 150 by 40 that runs on; its middle is where he is now. */
export const createWave = () => {
  let turn = 0
  let last = 0
  return (breath: number, step: number, pace: number) => {
    turn += step * pace
    // the wave runs on by itself, its height in the middle is his
    last = breath
    const offset = Math.asin(Math.max(-1, Math.min(1, last)))
    const isRising = Math.cos(turn) >= 0
    const middle = isRising ? offset : Math.PI - offset
    return {
      path: through(
        steps(0, 150, 5).map((x): Point => [x, 20 - 13 * Math.sin(middle + (x - 75) / 13)]),
      ),
      y: 20 - 13 * breath,
    }
  }
}
