// What stands in the sky of the first scene: the horizon with its scale, the real stars, and sun or moon.
import { markup } from '../markup.ts'
import type { Seen } from '../sky/astronomy.ts'
import { starsIn, type Star } from '../sky/stars.ts'
import type { Box, Point } from '../sloth/types.ts'
import { dot, line, steps, through } from './hand.ts'
import { moonFace } from './moon.ts'

/** Where the painted forest is on the first scene, at the top of the page. The same measures as in hero.css. */
export const woodIn = (width: number, height: number): Box => {
  const isVeryWide = width >= 2 * height
  const across = isVeryWide ? 1.325 * width : Math.max(1.06 * width, (1.38 * height * 2040) / 1152)
  const down = (across * 1152) / 2040
  return {
    // a narrow window shows more of the left part
    x: -0.03 * width + (width <= 900 ? 0.14 * (1.06 * width - across) : 0),
    y: -0.03 * height - (isVeryWide ? 0.1 * down : 0),
    width: across,
    height: down,
  }
}

/** The horizon, in percent of the painting's height. */
const HORIZON = 31

export const placeOn = (wood: Box, x: number, y: number): Point => [
  wood.x + (x / 100) * wood.width,
  wood.y + (y / 100) * wood.height,
]
const horizonOf = (wood: Box) => placeOn(wood, 0, HORIZON)[1]

type Body = Seen['sun']

/** The open sky of the painting ends 17.5 degrees over the horizon. */
export const isInPicture = ({ ahead, height, x }: Body) =>
  ahead && height > -1 && height < 17 && x > 2 && x < 98

export const air = (
  seen: Seen,
  stars: readonly Star[],
  wood: Box,
  size: readonly [width: number, height: number],
  isAround: boolean,
) => {
  const [width, height] = size
  const horizon = horizonOf(wood)
  const scale = steps(4, 98, 2)
    .map((x) => {
      const [at] = placeOn(wood, x, 0)
      return through([
        [at, horizon],
        [at, horizon + (x % 10 ? 5 : 11)],
      ])
    })
    .join('')
  const shown = starsIn(stars, seen.starsTurn)
    .map(({ x, y, magnitude }) => ({ place: placeOn(wood, x, y), magnitude }))
    .filter(({ place: [x, y] }) => y > 0 && y < horizon - 2 && x > 0 && x < width)
  // the note about the stars points at one that no words cover; the brightest come first
  const free = shown.find(({ place: [x, y] }) =>
    isAround
      ? // over its note, so that the arrow does not cross the words
        y > height * 0.03 && y < height * 0.115 && x > width * 0.44 && x < width * 0.74
      : y > 100 && y < horizon - 8 && (x < width * 0.2 || x > width * 0.8),
  )
  const radius = width * 0.018
  const body = ({ x, y }: Body, turn: number, inside: string) => {
    const [toX, toY] = placeOn(wood, x, y)
    return markup`<g transform="translate(${toX} ${toY}) rotate(${turn})">${inside}</g>`
  }
  const drawing = [
    line(
      through([
        [0, horizon],
        [width, horizon],
      ]),
    ),
    line(scale, 'thin'),
    ...shown.map(({ place, magnitude }) => dot(place, Math.max(0.8, 3.2 - magnitude * 0.5))),
    isInPicture(seen.sun) ? body(seen.sun, 0, markup`<circle r="${radius}" class="live"/>`) : '',
    isInPicture(seen.moon) ? body(seen.moon, seen.moonTurn, moonFace(seen, radius)) : '',
  ].join('')
  return { drawing, star: free?.place }
}
