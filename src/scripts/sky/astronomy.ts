// Sun and moon over a rainforest three degrees south of the equator, seen east-south-east: there every sunrise of the year fits into
// the open sky on the left. They stand where they really are: positions from the mean elements in Meeus, Astronomical
// Algorithms (ch. 25 and 47), good to about a degree. Only their size is larger than life; both are really half a degree wide.
import { clamp } from '../numbers.ts'

/** East, north and up. */
type Direction = readonly [east: number, north: number, up: number]

const DEGREE = Math.PI / 180
const LATITUDE = -3 * DEGREE
const VIEW = 115 * DEGREE
const TILT = 23.439 * DEGREE

/** From a place on the sky's own map (the ecliptic) to right ascension and declination. */
const equator = (longitude: number, latitude: number) => ({
  ascension: Math.atan2(
    Math.sin(longitude) * Math.cos(TILT) - Math.tan(latitude) * Math.sin(TILT),
    Math.cos(longitude),
  ),
  declination: Math.asin(
    Math.sin(latitude) * Math.cos(TILT) + Math.cos(latitude) * Math.sin(TILT) * Math.sin(longitude),
  ),
})

const above = (turn: number, declination: number): Direction => [
  -Math.cos(declination) * Math.sin(turn),
  Math.sin(declination) * Math.cos(LATITUDE) -
    Math.cos(declination) * Math.cos(turn) * Math.sin(LATITUDE),
  Math.sin(declination) * Math.sin(LATITUDE) +
    Math.cos(declination) * Math.cos(turn) * Math.cos(LATITUDE),
]

/**
 * Where a direction is in the painting, in percent of its width and height. One degree is one percent of the
 * width; the ridge of the far hills, at 31 percent, is the horizon.
 */
const painted = ([east, north, up]: Direction) => {
  const height = Math.asin(up) / DEGREE
  return {
    x: 50 + (((Math.atan2(east, north) - VIEW) / DEGREE + 540) % 360) - 180,
    y: 31 - height * 1.771,
    /** Over the horizon, in degrees. */
    height,
  }
}

const seen = (direction: Direction) => {
  const [east, north, up] = direction
  return {
    ...painted(direction),
    /** Before the visitor, not behind. */
    ahead: east * Math.sin(VIEW) + north * Math.cos(VIEW) > 0,
    /** The way its light falls in the picture: from the right, and from below. */
    falls: [east * Math.cos(VIEW) - north * Math.sin(VIEW), -up] as const,
  }
}

/** The sky at a moment (milliseconds since 1970) and an hour of the local solar day. */
export const skyAt = (time: number, hour: number) => {
  const day = time / 86_400_000 - 10_957.5
  const mean = (357.528 + 0.9856003 * day) * DEGREE
  const anomaly = (134.963 + 13.064993 * day) * DEGREE
  const sunAt = equator(
    (280.46 + 0.9856474 * day + 1.915 * Math.sin(mean) + 0.02 * Math.sin(2 * mean)) * DEGREE,
    0,
  )
  const moonAt = equator(
    (218.316 + 13.176396 * day + 6.289 * Math.sin(anomaly)) * DEGREE,
    5.128 * DEGREE * Math.sin((93.272 + 13.22935 * day) * DEGREE),
  )
  const turn = (hour - 12) * 15 * DEGREE
  const sun = above(turn, sunAt.declination)
  const moon = above(turn + sunAt.ascension - moonAt.ascension, moonAt.declination)
  /** The cosine of the angle between them. */
  const apart = clamp(sun[0] * moon[0] + sun[1] * moon[1] + sun[2] * moon[2], -1, 1)
  // a small step from the moon towards the sun shows where its lit side is
  const nudge = (i: 0 | 1 | 2) => moon[i] + (sun[i] - apart * moon[i]) * 0.01
  const [from, to] = [painted(moon), painted([nudge(0), nudge(1), nudge(2)])]
  return {
    sun: seen(sun),
    moon: seen(moon),
    apart,
    /** How much of the moon is lit, from 0 to 1. */
    lit: (1 - apart) / 2,
    /** Where its lit side is, in degrees clockwise from the right. The painting is 2040 by 1152. */
    moonTurn: Math.atan2((to.y - from.y) * 1152, (to.x - from.x) * 2040) / DEGREE,
    /** 1 at its mean distance, more when it is nearer. */
    moonSize: 385_001 / (385_001 - 20_905 * Math.cos(anomaly)),
    /** How far the stars have turned, in degrees. */
    starsTurn: (turn * 1.0027) / DEGREE,
  }
}
