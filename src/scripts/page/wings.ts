import type { Point } from '../sloth/types.ts'

/** How a butterfly is turned, in degrees. `turn`: 0 looks to the right, 90 at us, 180 to the left. `nose`: how far its head is up. */
export type Look = { readonly turn: number; readonly nose: number }

/** We look down on it a little. */
const ABOVE = 22

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180)
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180)

/**
 * Where a place of the body is on the screen: to the right, down, and how near it is to us. `along` the body towards its head,
 * `up` over its back, `out` to its left side.
 */
export const inSpace =
  ({ turn, nose }: Look) =>
  (along: number, up: number, out: number): readonly [...Point, near: number] => {
    const [fore, high] = [along * cos(nose) - up * sin(nose), along * sin(nose) + up * cos(nose)]
    const [right, near] = [fore * cos(turn) - out * sin(turn), fore * sin(turn) + out * cos(turn)]
    return [right, near * sin(ABOVE) - high * cos(ABOVE), high * sin(ABOVE) + near * cos(ABOVE)]
  }

/**
 * A wing is a flat picture that turns on the body, so on the screen it is that picture, pressed and slanted: one matrix. In the
 * picture the wing reaches to the right, and the head is at the top. `side`: 1 the left wing, -1 the right one. `raised`: 90
 * is upright over the back, 0 level.
 */
export const wingOf = (look: Look, side: 1 | -1, raised: number) => {
  const place = inSpace(look)
  const [outX, outY, near] = place(0, sin(raised), side * cos(raised))
  const [foreX, foreY] = place(1, 0, 0)
  return {
    matrix: [outX, outY, -foreX, -foreY] as const,
    near,
    /** Whether we see its upper side; the under side has other colours. */
    isUpper: (outY * foreX - outX * foreY) * side > 0,
  }
}
