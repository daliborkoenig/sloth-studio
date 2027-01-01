// Sun, moon and stars where the visitor is. The picture looks towards the noon sun: to the south, or to the north from south
// of it, so the whole way of the sun is in it, up on one side and down on the other. They stand where they really are:
// positions from the mean elements in Meeus, Astronomical Algorithms (ch. 25 and 47), until 2036 good to 0.02 degrees for the
// sun and 0.4 for the moon. Only their size is larger than life; both are really half a degree wide.
import { clamp } from '../numbers.ts'

/** Latitude and longitude, in degrees. */
export type Place = readonly [latitude: number, longitude: number]

/** East, north and up. */
type Direction = readonly [east: number, north: number, up: number]

const DEGREE = Math.PI / 180
const TILT = 23.439 * DEGREE
/** The radius of the earth, in kilometres. */
const EARTH = 6378

const sin = (degrees: number) => Math.sin(degrees * DEGREE)
const cos = (degrees: number) => Math.cos(degrees * DEGREE)
/** The same angle from -180 to 180 degrees. */
const around = (degrees: number) => (((degrees % 360) + 540) % 360) - 180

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

/** A place on the sky, `turn` radians after it stood highest, as a direction over a place at that latitude, in degrees. */
export const above = (turn: number, declination: number, latitude: number): Direction => [
  -Math.cos(declination) * Math.sin(turn),
  Math.sin(declination) * cos(latitude) - Math.cos(declination) * Math.cos(turn) * sin(latitude),
  Math.sin(declination) * sin(latitude) + Math.cos(declination) * Math.cos(turn) * cos(latitude),
]

/** Where a direction is in the picture that looks to `view`, in degrees: to the right of its middle, and over the horizon. */
export const placed = ([east, north, up]: Direction, view: number) => ({
  x: around(Math.atan2(east, north) / DEGREE - view),
  height: Math.asin(up) / DEGREE,
})

/**
 * How far up something stands in the picture, from 0 on the horizon to nearly 1 overhead. The first degrees count most: so
 * the low sun of a winter day is free of the hills too, and the high one of summer stays in the window. Over 90 degrees it
 * goes on upwards, to what stands behind the visitor.
 */
export const rise = (height: number) => {
  const up = sin(height)
  const part = 0.92 * up * (2 - Math.abs(up))
  return height > 90 ? 2 * 0.92 - part : part
}

/** The sky at a moment (milliseconds since 1970) over a place. */
export const skyAt = (time: number, [latitude, longitude]: Place) => {
  const day = time / 86_400_000 - 10_957.5
  const mean = sunMeanOn(day)
  const { longitude: moonLongitude, latitude: moonLatitude, distance } = moonOn(day)
  const sunLongitude = 280.46 + 0.9856474 * day + 1.915 * sin(mean) + 0.02 * sin(2 * mean)
  const sunAt = equator(sunLongitude * DEGREE, 0)
  const moonAt = equator(moonLongitude * DEGREE, moonLatitude * DEGREE)
  /** The right ascension that stands highest now, in degrees. */
  const starsTurn = around(280.4606 + 360.9856474 * day + longitude)
  const over = ({ ascension, declination }: typeof sunAt) =>
    above(starsTurn * DEGREE - ascension, declination, latitude)
  const view = latitude * DEGREE < sunAt.declination ? 0 : 180
  const sun = over(sunAt)
  const moon = fromTheGround(over(moonAt), distance)
  /** The cosine of the angle between them. */
  const apart = clamp(sun[0] * moon[0] + sun[1] * moon[1] + sun[2] * moon[2], -1, 1)
  // a small step from the moon towards the sun shows where its lit side is
  const nudge = (i: 0 | 1 | 2) => moon[i] + (sun[i] - apart * moon[i]) * 0.01
  const [from, to] = [placed(moon, view), placed(even([nudge(0), nudge(1), nudge(2)]), view)]
  const seen = (direction: Direction) => {
    const [east, north, up] = direction
    return {
      ...placed(direction, view),
      /** The way its light falls in the picture: from the right, and from below. */
      falls: [east * cos(view) - north * sin(view), -up] as const,
    }
  }
  return {
    latitude,
    /** The picture looks to the south (180) or to the north (0). */
    view,
    sun: seen(sun),
    moon: seen(moon),
    apart,
    /** How much of the moon is lit, from 0 to 1. */
    lit: (1 - apart) / 2,
    /** It grows while it runs ahead of the sun. */
    grows: around(moonLongitude - sunLongitude) > 0,
    /** Where its lit side is, in degrees clockwise from the right. */
    moonTurn: Math.atan2(from.height - to.height, around(to.x - from.x)) / DEGREE,
    /** 1 at its mean distance, more when it is nearer. */
    moonSize: 385_001 / distance,
    /** The right ascension that stands highest now, in degrees: it turns with the hour and with the season. */
    starsTurn,
    /** Days since noon of 1 January 2000. */
    day,
    /** How far sun and moon have come round, in degrees since then: whole rounds are still in it. */
    sunLongitude,
    moonLongitude,
    /** How far the sun has turned past its highest place, in degrees, and how far it stands from the equator, in radians. */
    sunTurn: around(starsTurn - sunAt.ascension / DEGREE),
    sunDeclination: sunAt.declination,
  }
}

export type Seen = ReturnType<typeof skyAt>
