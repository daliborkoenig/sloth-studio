// Four butterflies that live in the forests of the three-toed sloths, drawn so that one knows them when they are tiny.
import { markup } from '../markup.ts'

/** The outlines of a wing and of its inner, coloured part: the upper wing and the lower one. */
const BROAD = {
  high: 'M0 -7C7 -26 23 -42 40 -43C47 -43 47 -36 44 -28C41 -19 37 -12 32 -7C23 0 9 2 0 1Z',
  highIn: 'M3 -7C10 -24 22 -37 34 -38C38 -37 38 -31 36 -25C34 -18 31 -12 27 -8C19 -3 9 -1 3 -2Z',
  low: 'M0 -1C11 -2 25 -4 31 1C37 7 36 17 31 22C28 28 21 31 16 29C11 32 6 29 4 23C1 15 0 7 0 -1Z',
  lowIn: 'M2 2C12 1 23 -1 28 3C33 8 32 15 28 19C25 24 18 26 14 24C11 27 8 25 7 20C4 13 3 8 2 2Z',
}
const LONG = {
  high: 'M0 -6C8 -21 26 -35 45 -36C51 -35 50 -29 46 -23C41 -16 35 -10 29 -6C20 0 8 2 0 1Z',
  highIn: 'M3 -6C11 -19 27 -32 43 -33C47 -32 46 -28 43 -23C38 -16 33 -11 28 -8C19 -2 9 0 3 -1Z',
  low: 'M0 -1C10 -3 22 -4 28 0C33 5 32 13 27 18C22 24 14 26 9 23C4 19 1 9 0 -1Z',
  lowIn: 'M2 1C11 -1 21 -2 26 2C30 6 29 12 25 16C20 21 14 23 10 20C6 17 3 9 2 1Z',
}
const VEINS = 'M4 -5L30 -30M5 -4L31 -18M5 -3L25 -9M4 2L25 7M4 3L20 18M3 4L11 21'

type Outline = typeof BROAD
/** One side of a wing. `inner`: from the body to the edge, two colours of a soft change. `marks` lie on top. */
type Face = {
  readonly edge: string
  readonly inner: readonly [string, string]
  readonly marks?: string
}

const ring = (x: number, y: number, size: number) =>
  markup`<circle cx="${x}" cy="${y}" r="${size}" fill="#e3c87a"/><circle cx="${x}" cy="${y}" r="${size * 0.66}" fill="#241a14"/>`
const spot = (shape: string, colour: string) => `<path fill="${colour}" d="${shape}"/>`

export type Butterfly = {
  readonly outline: Outline
  /** Its size among the others, and how often it beats its wings in a second: slower than real ones, which looks more real. */
  readonly size: number
  readonly beats: number
  /** How far it opens its wings while it sits in the sun, in degrees: 90 not at all. */
  readonly opens: number
  readonly upper: Face
  readonly under: Face
}

const RED = 'M17 -27C24 -33 31 -33 33 -29C30 -22 24 -14 18 -11C15 -15 15 -22 17 -27Z'
const STRIPE = 'M3 3C12 2 21 3 27 6L26 10C19 7 11 7 4 8Z'
const WINDOWS =
  'M6 -7C11 -15 17 -19 20 -18C20 -12 15 -6 7 -3ZM22 -21C26 -28 31 -32 34 -31C34 -25 29 -19 24 -16ZM20 -9L30 -16L32 -12L24 -6ZM4 3C12 1 21 2 24 6C25 12 20 16 13 16C8 14 5 9 4 3ZM16 20L25 15L27 18L20 23Z'

export const BUTTERFLIES = {
  morpho: {
    outline: BROAD,
    size: 1.12,
    beats: 3.8,
    opens: 42,
    upper: { edge: '#14161f', inner: ['#1f66bd', '#62b9f5'] },
    under: {
      edge: '#493a26',
      inner: ['#6b5a3c', '#8d7650'],
      marks: ring(26, -19, 4.2) + ring(23, 9, 4.6) + ring(13, 17, 3.8),
    },
  },
  postman: {
    outline: LONG,
    size: 0.94,
    beats: 5,
    opens: 50,
    upper: {
      edge: '#1a1412',
      inner: ['#33241f', '#1a1412'],
      marks: spot(RED, '#f0553f') + spot(STRIPE, '#f3efc0'),
    },
    under: {
      edge: '#2a201c',
      inner: ['#4a3830', '#2f2420'],
      marks: spot(RED, '#dd8272') + spot(STRIPE, '#e2dcae'),
    },
  },
  malachite: {
    outline: BROAD,
    size: 1,
    beats: 4.4,
    opens: 35,
    upper: {
      edge: '#2c2316',
      inner: ['#3b2f1c', '#2c2316'],
      marks: spot(WINDOWS, '#bcd63f'),
    },
    under: {
      edge: '#8a6a3c',
      inner: ['#a58a50', '#8f7a45'],
      marks: spot(WINDOWS, '#c6d27a'),
    },
  },
  julia: {
    outline: LONG,
    size: 0.98,
    beats: 5.2,
    opens: 22,
    upper: { edge: '#3a1c10', inner: ['#cf5a14', '#f58a2c'] },
    under: { edge: '#8a5a34', inner: ['#b97f48', '#dba468'] },
  },
} satisfies Record<string, Butterfly>

const DARK = '#241a15'

const faceOf = (
  id: string,
  { high, highIn, low, lowIn }: Outline,
  { edge, inner, marks }: Face,
) => {
  const [near, far] = inner
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="4" cy="-2" r="44"><stop offset=".15" stop-color="${near}"/><stop offset=".95" stop-color="${far}"/></radialGradient><path fill="${edge}" d="${low}"/><path class="inner" fill="url(#${id})" d="${lowIn}"/><path fill="${edge}" d="${high}"/><path class="inner" fill="url(#${id})" d="${highIn}"/><path class="veins" fill="none" stroke="${edge}" stroke-width="1" stroke-opacity=".55" d="${VEINS}"/><g class="marks">${marks ?? ''}</g>`
}

/** Everything a butterfly is made of: the far wing, the body, the near wing. `createButterfly` gives each its place. */
export const drawButterfly = ({ outline, upper, under }: Butterfly) => {
  const wing = (name: string) =>
    `<g id="${name}"><g>${faceOf(`${name}-upper`, outline, upper)}</g><g>${faceOf(`${name}-under`, outline, under)}</g></g>`
  const line = (name: string, width: number) =>
    markup`<path id="${name}" fill="none" stroke="${DARK}" stroke-width="${width}" stroke-linecap="round"/>`
  return (
    line('fly-legs', 1.3) +
    wing('fly-far') +
    line('fly-tail', 4) +
    line('fly-chest', 6.4) +
    line('fly-feelers', 1.2) +
    wing('fly-near')
  )
}
