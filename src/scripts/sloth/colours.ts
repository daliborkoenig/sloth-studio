import { markup } from '../markup.ts'
import type { Filter, Three } from './types.ts'

/** How much of the red, green and blue that was there is in each colour that comes out. */
export type Matrix = readonly [red: Three, green: Three, blue: Three]

export const DAY: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
const GREY: Three = [0.213, 0.715, 0.072]
const TURN: Matrix = [
  [-0.213, -0.715, 0.928],
  [0.143, 0.14, -0.283],
  [-0.787, 0.715, 0.072],
]

/**
 * A CSS filter as one matrix, worked out once instead of on every picture. The numbers are the standard's:
 * https://www.w3.org/TR/filter-effects-1/#ShorthandEquivalents
 */
export const filtered = ([brightness, saturation, hue]: Filter): Matrix => {
  const angle = (hue * Math.PI) / 180
  const cell = (one: number, grey: number, turn: number) =>
    brightness * (grey + saturation * (Math.cos(angle) * (one - grey) + Math.sin(angle) * turn))
  const row = (one: Three, turn: Three): Three => [
    cell(one[0], GREY[0], turn[0]),
    cell(one[1], GREY[1], turn[1]),
    cell(one[2], GREY[2], turn[2]),
  ]
  return [row(DAY[0], TURN[0]), row(DAY[1], TURN[1]), row(DAY[2], TURN[2])]
}

/** A colour of the page, "#rrggbb", as the matrix makes it. */
export const tinted = (colour: string, matrix: Matrix) => {
  const part = (from: number) => parseInt(colour.slice(from, from + 2), 16)
  const [red, green, blue] = [part(1), part(3), part(5)]
  const made = (row: Three) => row[0] * red + row[1] * green + row[2] * blue
  return markup`rgb(${made(matrix[0])} ${made(matrix[1])} ${made(matrix[2])})`
}
