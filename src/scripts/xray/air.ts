// What stands in the sky of the first scene: the horizon with its scale, the real stars, and sun or moon.
import { markup } from '../markup.ts'
import { rise, type Seen } from '../sky/astronomy.ts'
import { starsIn, type Star } from '../sky/stars.ts'
import type { Box, Point } from '../sloth/types.ts'
import { dot, line, steps, through } from './hand.ts'
import { moonFace } from './moon.ts'

/** Where the painted forest is on the first scene, at the top of the page. The same measures as in hero.css. */
export const woodIn = (width: number, height: number): Box => {
  const isVeryWide = width >= 2 * height
  const across = isVeryWide ? 1.325 * width : Math.max(1.06 * width, (1.38 * height * 2040) / 1152)
  const down = (across * 1152) / 2040
  const gutter = Math.max(0.05 * width, 20, (width - 1280) / 2)
  return {
    // a narrow window shows more of the left part
    x:
      width <= 900
        ? -0.03 * width + 0.14 * (1.06 * width - across)
        : Math.min(-0.03 * width, gutter - 0.1 * across),
    y: -0.03 * height - (isVeryWide ? (width <= 1600 ? 0.045 : 0.07) * down : 0),
    width: across,
    height: down,
  }
}

/** Where something in the sky is on the first scene. The same measures as in hero.css. */
const skyIn = (wood: Box, width: number) => {
  const horizon = wood.y + 0.385 * wood.height
  const [middle, degree] = width <= 900 ? [0.5, 0.0034] : [0.35, 0.0022]
  const up = 0.94 * horizon
  return {
    horizon,
    up,
    placeOf: ({ x, height }: { readonly x: number; readonly height: number }): Point => [
      (middle + x * degree) * width,
      horizon - rise(height) * up,
    ],
  }
}

type Body = Seen['sun']

/** Fainter stars would only be dust on the drawing. */
const FAINTEST = 3.4

export const air = (
  seen: Seen,
  stars: readonly Star[],
  wood: Box,
  size: readonly [width: number, height: number],
  isAround: boolean,
) => {
  const [width, height] = size
  const { horizon, up, placeOf } = skyIn(wood, width)
  const scale = steps(-180, 300, 10)
    .map((x) => {
      const [at] = placeOf({ x, height: 0 })
      return through([
        [at, horizon],
        [at, horizon + (x % 90 ? 5 : 11)],
      ])
    })
    .join('')
  const shown = starsIn(stars, seen)
    .filter(({ magnitude }) => magnitude < FAINTEST)
    .map((star) => ({ place: placeOf(star), magnitude: star.magnitude }))
    .filter(({ place: [x, y] }) => y > 0 && y < horizon - 2 && x > 0 && x < width)
  // the note about the stars points at one that no words cover; the brightest come first
  const free = shown.find(({ place: [x, y] }) =>
    isAround
      ? // over its note, so that the arrow does not cross the words
        y > height * 0.03 && y < height * 0.115 && x > width * 0.44 && x < width * 0.74
      : y > 100 && y < horizon - 8 && (x < width * 0.2 || x > width * 0.8),
  )
  const radius = 0.11 * up
  const body = (where: Body, turn: number, inside: string) => {
    const [toX, toY] = placeOf(where)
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
    seen.sun.height > -1 ? body(seen.sun, 0, markup`<circle r="${radius}" class="live"/>`) : '',
    seen.moon.height > -1 ? body(seen.moon, seen.moonTurn, moonFace(seen, radius)) : '',
  ].join('')
  return { drawing, star: free?.place }
}
