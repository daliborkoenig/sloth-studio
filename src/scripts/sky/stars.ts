import { markup } from '../markup.ts'
import { above, painted } from './astronomy.ts'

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

/** The stars in the open sky of the painting, in percent of its width and height. `turn` is `starsTurn` of the sky. */
export const starsIn = (stars: readonly Star[], turn: number) =>
  stars
    .map((star) => ({
      ...painted(above(turn * DEGREE - star.ascension, star.declination)),
      magnitude: star.magnitude,
    }))
    .filter(({ x, y, height }) => height > 0 && x > -4 && x < 104 && y > -4)

/** Each star a shadow of one dot in the upper left corner; 1em is a hundredth of the painting's width (2040 by 1152). */
export const shadows = (stars: ReturnType<typeof starsIn>) =>
  stars
    .map(({ x, y, magnitude }) => {
      const spread = Math.max(0, 0.11 - magnitude * 0.03)
      const shine = Math.min(1, Math.max(0.35, 1.15 - magnitude * 0.17))
      return markup`${x}em ${(y * 1152) / 2040}em 0 ${spread}em rgb(255 255 255/${shine})`
    })
    .join()
