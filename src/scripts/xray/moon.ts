// The moon as it looks now, and why: sun, earth and moon seen from above.
import { markup } from '../markup.ts'
import type { Seen } from '../sky/astronomy.ts'
import type { Point } from '../sloth/types.ts'
import { arrow, DEGREE, line, word } from './hand.ts'

/** The angle between sun and moon, in degrees. */
export const apartIn = ({ apart }: Seen) => Math.acos(apart) / DEGREE

export const percent = (share: number) => String(Math.round(share * 100))

/** Its face with the lit part on the right; who draws it turns it towards the sun. */
export const moonFace = ({ apart }: Seen, radius: number) =>
  markup`<circle r="${radius}" class="disc"/><path class="ink" d="M0 ${-radius}A${radius} ${radius} 0 0 1 0 ${radius}A${Math.abs(apart) * radius} ${radius} 0 0 ${apart < 0 ? 1 : 0} 0 ${-radius}Z"/>`

const EARTH: Point = [250, 150]
const ROUND = 102

/** A ball whose left half is in the sunlight. */
const half = ([x, y]: Point, radius: number) =>
  markup`<circle cx="${x}" cy="${y}" r="${radius}" class="disc"/><path d="M${x} ${y - radius}A${radius} ${radius} 0 0 0 ${x} ${y + radius}Z" class="ink"/>`

/** The inside of an SVG of 520 by 280. */
export const fromAbove = (seen: Seen) => {
  const angle = apartIn(seen)
  // it grows while it runs ahead of the sun
  const grows = (((seen.moonLongitude - seen.sunLongitude) % 360) + 360) % 360 < 180
  const at = (turn: number, far: number): Point => {
    const way = (180 + (grows ? turn : -turn)) * DEGREE
    return [EARTH[0] + far * Math.cos(way), EARTH[1] - far * Math.sin(way)]
  }
  const moon = at(angle, ROUND)
  const [bowX, bowY] = at(angle, 38)
  const [nameX, nameY] = at(angle / 2, 63)
  const left = moon[0] < EARTH[0]
  const rays = [62, 106, 150, 194, 238].map((y, i) =>
    line(arrow([6, y], [78, y], 70 + i, 0.02), 'gold'),
  )
  return [
    ...rays,
    word([6, 40], 'sunlight', 'start'),
    markup`<circle cx="${EARTH[0]}" cy="${EARTH[1]}" r="${ROUND}" class="thin dashed"/>`,
    markup`<path d="M${EARTH[0]} ${EARTH[1]}H100" class="gold thin"/>`,
    markup`<path d="M${EARTH[0]} ${EARTH[1]}L${moon[0]} ${moon[1]}" class="thin"/>`,
    markup`<path d="M${EARTH[0] - 38} ${EARTH[1]}A38 38 0 0 ${grows ? 0 : 1} ${bowX} ${bowY}"/>`,
    word([nameX, nameY + 7], `${String(Math.round(angle))}°`),
    half(EARTH, 16),
    half(moon, 13),
    word([EARTH[0] + 6, EARTH[1] + 40], 'earth'),
    word([moon[0] + (left ? -22 : 22), moon[1] + 6], 'moon', left ? 'end' : 'start'),
    word([452, 96], 'from here:'),
    `<g transform="translate(452 150)">${moonFace(seen, 34)}</g>`,
    word([452, 214], `${percent(seen.lit)} % lit`),
  ].join('')
}
