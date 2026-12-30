// Sun and moon over a rainforest three degrees south of the equator, seen east-south-east: there every sunrise of the year fits into
// the open sky on the left. They stand where they really are: positions from the mean elements in Meeus, Astronomical
// Algorithms (ch. 25 and 47), until 2036 good to 0.02 degrees for the sun and 0.4 for the moon. Only their size is larger
// than life; both are really half a degree wide.
import { clamp } from '../numbers.ts'

/** East, north and up. */
type Direction = readonly [east: number, north: number, up: number]

const DEGREE = Math.PI / 180
const LATITUDE = -3 * DEGREE
const VIEW = 115 * DEGREE
const TILT = 23.439 * DEGREE
/** The radius of the earth, in kilometres. */
const EARTH = 6378

const sin = (degrees: number) => Math.sin(degrees * DEGREE)
const cos = (degrees: number) => Math.cos(degrees * DEGREE)

/** Where the sun would be on a round way, in degrees from its nearest point. */
const sunMeanOn = (day: number) => 357.528 + 0.9856003 * day

/** The largest terms of Meeus's tables 47.A and 47.B, `day` days after noon of 1 January 2000. */
const moonOn = (day: number) => {
  const sunMean = sunMeanOn(day)
  const mean = 134.963 + 13.064993 * day
  const node = 93.272 + 13.22935 * day
  const twice = 2 * (297.85 + 12.190749 * day)
  return {
    longitude:
      218.316 +
      13.176396 * day +
      6.289 * sin(mean) +
      1.274 * sin(twice - mean) +
      0.658 * sin(twice) +
      0.214 * sin(2 * mean) -
      0.186 * sin(sunMean) -
      0.114 * sin(2 * node),
    latitude:
      5.128 * sin(node) +
      0.281 * sin(mean + node) +
      0.278 * sin(mean - node) +
      0.173 * sin(twice - node),
    /** In kilometres, from the middle of the earth. */
    distance: 385_001 - 20_905 * cos(mean) - 3699 * cos(twice - mean) - 2956 * cos(twice),
  }
}

/** The same direction with length 1. */
const even = ([east, north, up]: Direction): Direction => {
  const length = Math.hypot(east, north, up)
  return [east / length, north / length, up / length]
}

/** The moon is so near that from the ground it stands up to a degree lower than from the middle of the earth. */
const fromTheGround = ([east, north, up]: Direction, distance: number) =>
  even([east, north, up - EARTH / distance])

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

/** A place on the sky, `turn` radians after it stood highest, as a direction over the forest. */
export const above = (turn: number, declination: number): Direction => [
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
export const painted = ([east, north, up]: Direction) => {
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
  const mean = sunMeanOn(day)
  const { longitude, latitude, distance } = moonOn(day)
  const sunLongitude = 280.46 + 0.9856474 * day + 1.915 * sin(mean) + 0.02 * sin(2 * mean)
  const sunAt = equator(sunLongitude * DEGREE, 0)
  const moonAt = equator(longitude * DEGREE, latitude * DEGREE)
  const turn = (hour - 12) * 15 * DEGREE
  const sun = above(turn, sunAt.declination)
  const moon = fromTheGround(
    above(turn + sunAt.ascension - moonAt.ascension, moonAt.declination),
    distance,
  )
  /** The cosine of the angle between them. */
  const apart = clamp(sun[0] * moon[0] + sun[1] * moon[1] + sun[2] * moon[2], -1, 1)
  // a small step from the moon towards the sun shows where its lit side is
  const nudge = (i: 0 | 1 | 2) => moon[i] + (sun[i] - apart * moon[i]) * 0.01
  const [from, to] = [painted(moon), painted(even([nudge(0), nudge(1), nudge(2)]))]
  return {
    sun: seen(sun),
    moon: seen(moon),
    apart,
    /** How much of the moon is lit, from 0 to 1. */
    lit: (1 - apart) / 2,
    /** Where its lit side is, in degrees clockwise from the right. The painting is 2040 by 1152. */
    moonTurn: Math.atan2((to.y - from.y) * 1152, (to.x - from.x) * 2040) / DEGREE,
    /** 1 at its mean distance, more when it is nearer. */
    moonSize: 385_001 / distance,
    /** The right ascension that stands highest now, in degrees: it turns with the hour and with the season. */
    starsTurn: (turn + sunAt.ascension) / DEGREE,
    /** Days since noon of 1 January 2000. */
    day,
    /** How far sun and moon have come round, in degrees since then: whole rounds are still in it. */
    sunLongitude,
    moonLongitude: longitude,
    /** How far the sun stands from the sky's equator, in radians, as `above` takes it. */
    sunDeclination: sunAt.declination,
  }
}

export type Seen = ReturnType<typeof skyAt>
