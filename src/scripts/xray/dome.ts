// The whole sky around him: a dome, seen from behind him and a little above. The picture shows its far half.
import mark from '../../assets/brand/sloth-studio-mark-light.svg'
import { markup } from '../markup.ts'
import { above, type Seen } from '../sky/astronomy.ts'
import type { Star } from '../sky/stars.ts'
import type { Point } from '../sloth/types.ts'
import { DEGREE, dot, line, steps, through, word, type Anchor } from './hand.ts'
import { moonFace } from './moon.ts'

type Direction = ReturnType<typeof above>

/** The drawing is 760 by 590. */
const [WIDTH, RADIUS, X, Y] = [760, 262, 380, 296]
const LEAN = 21 * DEGREE
const NAMES = ['Sirius', 'Canopus', 'Arcturus']

/** How far a direction goes to the right and away from the reader, who looks to `view`: south, or north. */
const turned = ([east, north]: Direction, view: number) => {
  const [cos, sin] = [Math.cos(view * DEGREE), Math.sin(view * DEGREE)]
  return { right: east * cos - north * sin, away: east * sin + north * cos }
}
/** Where a direction is on the paper; `far` 1 is on the dome. */
const at = (view: number, place: Direction, far = 1): Point => {
  const { right, away } = turned(place, view)
  const up = place[2]
  return [
    X + RADIUS * far * right,
    Y - RADIUS * far * (up * Math.cos(LEAN) + away * Math.sin(LEAN)),
  ]
}
/** On the side of the dome that is towards the reader. */
const isNear = (view: number, place: Direction) =>
  turned(place, view).away * Math.cos(LEAN) - place[2] * Math.sin(LEAN) < 0

const direction = (azimuth: number, height: number): Direction => [
  Math.cos(height * DEGREE) * Math.sin(azimuth * DEGREE),
  Math.cos(height * DEGREE) * Math.cos(azimuth * DEGREE),
  Math.sin(height * DEGREE),
]
const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

const horizonOf = (view: number) =>
  steps(0, 360, 4).map((azimuth) => at(view, direction(azimuth, 0)))
const WINDS = [
  ['N', 0],
  ['E', 90],
  ['S', 180],
  ['W', 270],
] as const

/** Where the sun is on the paper today, `turn` degrees after it stood highest. */
const sunAt = ({ sunDeclination, latitude }: Seen, turn: number) =>
  above(turn * DEGREE, sunDeclination, latitude)

/** How far the sun has turned where it is nearest to a place on the paper, in degrees. */
export const turnAt = (seen: Seen, place: Point) => {
  const far = (turn: number) => apart(at(seen.view, sunAt(seen, turn)), place)
  return steps(-180, 179, 1).reduce((best, turn) => (far(turn) < far(best) ? turn : best))
}

/** The sun's way today, cut where it crosses the horizon. */
const wayOf = (seen: Seen) => {
  const way = steps(-180, 180, 1.5).map((turn) => sunAt(seen, turn))
  const paper = way.map((place) => at(seen.view, place))
  const part = (isOver: boolean) => {
    let path = ''
    let open = false
    way.forEach((place, i) => {
      const [here, before] = [paper[i], paper[i - 1]]
      if (here && place[2] >= 0 === isOver) {
        path += open ? 'L' : 'M'
        // from the last place on the other side, or there would be a gap
        path += open || !before ? '' : `${through([before]).slice(1)}L`
        path += through([here]).slice(1)
        open = true
      } else {
        open = false
      }
    })
    return path
  }
  return { over: part(true), under: part(false), places: paper }
}

/** Puts names where the fewest lines and words are in their way. */
const createNames = (busy: readonly Point[], larger: number) => {
  const taken: (readonly [left: number, top: number, right: number, bottom: number])[] = []
  return ([x, y]: Point, text: string) => {
    const [wide, high] = [text.length * 11.2 * larger, 26 * larger]
    const spots: readonly (readonly [number, number, Anchor, number])[] = [
      [28, 7, 'start', 28],
      [-28, 7, 'end', -28 - wide],
      [0, 46 * larger, 'middle', -wide / 2],
      [0, -32, 'middle', -wide / 2],
    ]
    const [best] = spots
      .map(([right, below, anchor, from]) => {
        const box = [x + from, y + below - high, x + from + wide, y + below + 6] as const
        const crossed = busy.filter(
          (p) => p[0] > box[0] - 6 && p[0] < box[2] + 6 && p[1] > box[1] - 6 && p[1] < box[3] + 6,
        ).length
        const cut = box[0] < 0 || box[2] > WIDTH
        const covers = taken.some(
          (t) => t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1],
        )
        return {
          place: [x + right, y + below] as const,
          anchor,
          box,
          bad: crossed + (cut ? 20 : 0) + (covers ? 20 : 0),
        }
      })
      .toSorted((a, b) => a.bad - b.bad)
    if (!best) {
      return ''
    }
    taken.push(best.box)
    return word(best.place, text, best.anchor, 'name')
  }
}

const heightOf = (height: number) =>
  `${String(Math.abs(Math.round(height)))}° ${height < 0 ? 'down' : 'up'}`

/**
 * The inside of an SVG of 760 by 590. `larger`: how much larger the words are written on a phone. `hours`: how far the sun
 * has turned at some times of the visitor's day, and what their clock says then.
 */
export const dome = (
  seen: Seen,
  stars: readonly Star[],
  larger: number,
  hours: readonly (readonly [turn: number, clock: string])[],
) => {
  const { view } = seen
  const sun = direction(seen.sun.x + view, seen.sun.height)
  const moon = direction(seen.moon.x + view, seen.moon.height)
  const [sunPlace, moonPlace] = [at(view, sun), at(view, moon)]
  const horizon = horizonOf(view)
  const isFree = (place: Point, far: number) =>
    apart(place, sunPlace) > far && apart(place, moonPlace) > far
  const way = wayOf(seen)
  const marks = hours.map(([turn, clock]) => {
    const there = sunAt(seen, turn)
    const [place, beside] = [at(view, there), at(view, there, 1.07)]
    return { clock, place, beside, to: beside[0] > X ? 1 : -1 }
  })
  const winds = WINDS.map(([name, azimuth]) => ({
    name,
    place: at(view, direction(azimuth, 0), 1.09),
  }))
  const name = createNames(
    [
      ...way.places,
      ...horizon,
      ...winds.map(({ place }) => place),
      ...marks.flatMap(({ beside: [x, y], to }) =>
        [8, 26, 44, 62].map((far): Point => [x + far * to, y]),
      ),
      sunPlace,
      moonPlace,
      [X, Y],
    ],
    larger,
  )
  const dots = stars.map((star, i) => {
    const place = above(seen.starsTurn * DEGREE - star.ascension, star.declination, seen.latitude)
    if (star.magnitude > 3.9 || place[2] < 0) {
      return ''
    }
    const [x, y] = at(view, place)
    const called = NAMES[i]
    const isNamed = called && !isNear(view, place) && isFree([x, y], 95)
    return (
      dot(
        [x, y],
        Math.max(0.8, 3.3 - star.magnitude * 0.62),
        isNear(view, place) ? 'ink faint' : 'ink',
      ) + (isNamed ? word([x + 11, y + 6], called, 'start', 'small') : '')
    )
  })
  // a small step from the moon towards the sun, on the paper
  const towards = at(view, [
    moon[0] + (sun[0] - seen.apart * moon[0]) * 0.02,
    moon[1] + (sun[1] - seen.apart * moon[1]) * 0.02,
    moon[2] + (sun[2] - seen.apart * moon[2]) * 0.02,
  ])
  const turn = Math.atan2(towards[1] - moonPlace[1], towards[0] - moonPlace[0]) / DEGREE
  const rays = steps(0, 330, 30).map((angle) => {
    const [cos, sin] = [Math.cos(angle * DEGREE), Math.sin(angle * DEGREE)]
    return through([
      [20 * cos, 20 * sin],
      [26 * cos, 26 * sin],
    ])
  })
  return [
    markup`<circle cx="${X}" cy="${Y}" r="${RADIUS}" class="thin"/>`,
    line(through(horizon)),
    ...winds.map(({ name: wind, place: [x, y] }) => word([x, y + 7], wind)),
    ...dots,
    line(way.over, 'strong'),
    line(way.under, 'under'),
    ...marks.map(
      ({ clock, place, beside: [x, y], to }) =>
        dot(place, 4) +
        (isFree(place, 46)
          ? word([x + 5 * to, y + 6], clock, to > 0 ? 'start' : 'end', 'small')
          : ''),
    ),
    line(through([[X, Y], sunPlace]), 'gold thin'),
    line(through([[X, Y], moonPlace]), 'thin'),
    markup`<image href="${mark}" x="${X - 23}" y="${Y - 23}" width="46" height="46"/>`,
    markup`<g transform="translate(${sunPlace[0]} ${sunPlace[1]})" class="grab"><circle r="30" class="reach"/><circle r="15" class="live"/><path class="gold" d="${rays.join('')}"/></g>`,
    markup`<g transform="translate(${moonPlace[0]} ${moonPlace[1]}) rotate(${turn})">${moonFace(seen, 15)}</g>`,
    name(sunPlace, `sun, ${heightOf(seen.sun.height)}`),
    name(moonPlace, `moon, ${heightOf(seen.moon.height)}`),
  ].join('')
}
