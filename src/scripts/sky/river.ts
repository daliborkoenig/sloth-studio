// The river flows as water did in the games of the 1980s: no picture moves. Every dot of the water knows its place in a
// table of colours, and only the table is shifted, always by whole places. That is so little work that it needs no
// graphics card.
import streaks from '../../assets/scenes/river-streaks.webp'
import shape from '../../assets/scenes/river-water.webp'
import { find } from '../find.ts'
import { RIBBON } from './ribbon.ts'

/** The canvas: three quarters as fine as the painting under it. */
const [WIDTH, HEIGHT] = [1032, 432]
/** The table: how many places it has along the river and across it. Half as many at each further level, for water further away. */
const [ALONG, ACROSS, LEVELS] = [2048, 128, 6]
/** How much of the river it covers before it begins again, in metres, and how far the water flows in a second. */
const [METRES, PACE] = [400, 12]

/** A corner of the ribbon: where it is on the canvas, and in the table of the finest level. */
type Corner = readonly [x: number, y: number, along: number, across: number]

/** The dots of the water that read one level of the table: which they are, in which row of it, and how far along. */
type Dots = { readonly at: number[]; readonly row: number[]; readonly along: number[] }

const unpack = async (address: string) => {
  const image = new Image()
  image.src = address
  await image.decode()
  return image
}

const sized = (width: number, height: number, image: CanvasImageSource) => {
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    throw new Error('This browser cannot draw the river')
  }
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, width, height)
  return { canvas, data: context.getImageData(0, 0, width, height).data }
}

/** Gives every dot of the water its place in the table. */
const placeDots = (isWater: (dot: number) => boolean) => {
  const levels = Array.from({ length: LEVELS }, (): Dots => ({ at: [], row: [], along: [] }))
  const known = new Uint8Array(WIDTH * HEIGHT)
  const fill = (a: Corner, b: Corner, c: Corner) => {
    const [abX, abY, acX, acY] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]]
    const area = abX * acY - acX * abY
    /** How many places of the table one dot goes on. */
    const steps = (k: 2 | 3) => {
      const [ab, ac] = [b[k] - a[k], c[k] - a[k]]
      return Math.hypot(ab * acY - ac * abY, ac * abX - ab * acX) / Math.abs(area)
    }
    const coarse = Math.round(Math.log2(Math.max(steps(2), steps(3))) - 0.3)
    const level = Math.max(0, Math.min(LEVELS - 1, coarse))
    const dots = levels[level]
    if (!area || !dots) {
      return
    }
    const [long, wide] = [ALONG >> level, ACROSS >> level]
    const [left, right] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0])]
    const [top, bottom] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])]
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(HEIGHT - 1, bottom); y++) {
      for (let x = Math.max(0, Math.floor(left)); x <= Math.min(WIDTH - 1, right); x++) {
        const dot = y * WIDTH + x
        const toB = ((x - a[0]) * acY - acX * (y - a[1])) / area
        const toC = (abX * (y - a[1]) - (x - a[0]) * abY) / area
        // a hair more than the triangle, or a dot between two of them belongs to none
        if (known[dot] || Math.min(toB, toC, 1 - toB - toC) < -0.001 || !isWater(dot)) {
          continue
        }
        known[dot] = 1
        const along = a[2] + toB * (b[2] - a[2]) + toC * (c[2] - a[2])
        const across = a[3] + toB * (b[3] - a[3]) + toC * (c[3] - a[3])
        dots.at.push(dot)
        dots.row.push(Math.min(wide - 1, Math.floor(across / 2 ** level)) * long)
        dots.along.push(Math.floor(along / 2 ** level))
      }
    }
  }
  const lines = RIBBON.map(([x, y, toX, toY, metres]): readonly [Corner, Corner] => {
    const along = (metres / METRES) * ALONG
    return [
      [(x / 1000) * WIDTH, (y / 1000) * HEIGHT, along, 0],
      [(toX / 1000) * WIDTH, (toY / 1000) * HEIGHT, along, ACROSS],
    ]
  })
  let before: readonly [Corner, Corner] | undefined
  for (const line of lines) {
    if (before) {
      fill(before[0], before[1], line[0])
      fill(line[0], before[1], line[1])
    }
    before = line
  }
  return levels
}

const prepare = async (box: HTMLElement, signal: AbortSignal) => {
  const [water, picture] = await Promise.all([unpack(shape), unpack(streaks)])
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context || signal.aborted) {
    return undefined
  }
  const inside = sized(WIDTH, HEIGHT, water).data
  let finer: CanvasImageSource = picture
  const levels = placeDots((dot) => (inside[dot * 4 + 3] ?? 0) > 127).map((dots, level) => {
    const long = ALONG >> level
    const table = sized(long, ACROSS >> level, finer)
    finer = table.canvas
    return {
      at: Uint32Array.from(dots.at),
      row: Uint32Array.from(dots.row),
      along: Uint32Array.from(dots.along),
      last: long - 1,
      colours: new Uint32Array(table.data.buffer),
    }
  })
  box.append(canvas)
  signal.addEventListener('abort', () => {
    canvas.remove()
  })
  const image = context.createImageData(WIDTH, HEIGHT)
  const seen = new Uint32Array(image.data.buffer)
  let shown = -1
  return (metres: number) => {
    const shift = Math.floor((metres / METRES) * ALONG)
    if (shift === shown) {
      return
    }
    shown = shift
    for (const [level, { at, row, along, last, colours }] of levels.entries()) {
      const by = shift >> level
      for (let i = 0; i < at.length; i++) {
        // the table is as long as a power of two: `&` begins it again
        seen[at[i] ?? 0] = colours[(row[i] ?? 0) + (((along[i] ?? 0) + by) & last)] ?? 0
      }
    }
    context.putImageData(image, 0, 0)
  }
}

/**
 * The water of the river; the other places have none of this, theirs slides by in the style sheet. Its pictures are fetched
 * when it first flows. Where they do not come, the painted river stands still.
 */
export const createRiver = (hero: HTMLElement, signal: AbortSignal) => {
  const root = document.documentElement
  let draw: ((metres: number) => void) | undefined
  let isAsked = false
  let passed = 0
  return {
    flow: (seconds: number) => {
      // the blueprint hides it
      if (root.dataset.scene !== 'river' || root.dataset.xray === 'on') {
        return
      }
      if (!isAsked) {
        isAsked = true
        prepare(find(hero, '.water i', HTMLElement), signal).then((made) => {
          draw = made
        }, reportError)
      }
      passed += seconds
      draw?.(passed * PACE)
    },
  }
}
