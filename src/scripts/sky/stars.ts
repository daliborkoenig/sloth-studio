import { markup } from '../markup.ts'
import { clamp, snap } from '../numbers.ts'
import { above, placed, rise, type Seen } from './astronomy.ts'

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const DEGREE = Math.PI / 180

export type Star = {
  /** Right ascension and declination, in radians. */
  readonly ascension: number
  readonly declination: number
  /** As astronomers count it: the smaller, the brighter. */
  readonly magnitude: number
}

/** Unpacks the text of star-places.ts. */
export const readStars = (places: string): readonly Star[] =>
  Array.from({ length: places.length / 5 }, (_, i) => {
    const digit = (at: number) => DIGITS.indexOf(places.charAt(i * 5 + at))
    return {
      ascension: (((digit(0) * 64 + digit(1)) * 360) / 4095) * DEGREE,
      declination: (((digit(2) * 64 + digit(3)) * 180) / 4095 - 90) * DEGREE,
      magnitude: digit(4) / 10 - 1.5,
    }
  })

/** How far to the right a wide window reaches, in degrees: hero.css has the middle and how large a degree is. */
const RIGHT = 305

/** How far up the window reaches: over the highest point of the sky and down again behind the visitor. */
const TOP = 143

/**
 * The stars over the horizon. A wide window shows more than once around: where it goes on to the right, the stars from the
 * left come again.
 */
export const starsIn = (
  stars: readonly Star[],
  { starsTurn, latitude, view }: Pick<Seen, 'starsTurn' | 'latitude' | 'view'>,
) =>
  stars
    .map((star) => ({
      ...placed(above(starsTurn * DEGREE - star.ascension, star.declination, latitude), view),
      magnitude: star.magnitude,
    }))
    // high up the picture is pressed together: there only the brighter ones are drawn, or they make a line
    .filter(
      ({ height, magnitude }) => height > 0 && magnitude < 5.4 - Math.max(0, height - 35) / 13,
    )
    .flatMap((star) => [
      star,
      { ...star, x: star.x > 0 ? star.x - 180 : star.x + 180, height: 180 - star.height },
    ])
    .filter(({ height }) => height < TOP)
    .flatMap((star) => (star.x + 360 < RIGHT ? [star, { ...star, x: star.x + 360 }] : [star]))

/** Each star a shadow of one dot, which stands on the horizon in the middle; hero.css says how large a degree is. */
export const shadows = (stars: ReturnType<typeof starsIn>) =>
  stars
    .map(({ x, height, magnitude }) => {
      const up = snap(-rise(height), 0.001)
      const shine = snap(clamp(1.3 - magnitude * 0.2, 0.3, 1) * (magnitude > 3 ? 0.8 : 1), 0.01)
      // the bright ones are a little larger and glow
      const size = snap(clamp(0.9 - magnitude * 0.3, 0, 1.3), 0.1)
      // the many faint ones have none: nobody would see it, and a slow computer would draw it at every step of a cloud
      const glow = magnitude > 3 ? 0 : snap(clamp(2.6 - magnitude * 0.6, 0.6, 3), 0.1)
      return markup`calc(${x}*var(--degree)) calc(${up}*var(--up)) ${glow}px ${size}px rgb(255 255 255/${shine})`
    })
    .join()
