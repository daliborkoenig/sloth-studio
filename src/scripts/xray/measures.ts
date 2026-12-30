// Measures as on a plan, read from the page itself: the title, the button, the switch and the mark.
import { find } from '../find.ts'
import type { Point } from '../sloth/types.ts'
import { DEGREE, line, stroke, through, word } from './hand.ts'

type Edges = {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

const edgesIn = (hero: DOMRect, { left, right, top, bottom }: DOMRect): Edges => ({
  left: left - hero.left,
  right: right - hero.left,
  top: top - hero.top,
  bottom: bottom - hero.top,
})

/** The words themselves, not the box they are centred in. */
const wordsOf = (element: Element) => {
  const range = document.createRange()
  range.selectNodeContents(element)
  return range.getBoundingClientRect()
}

const title = (element: Element, { left, right, top }: Edges) => {
  const { fontFamily, fontSize, fontWeight } = getComputedStyle(element)
  const font = fontFamily.split(',')[0]?.replace(/["']/g, '') ?? ''
  const y = top - 2
  return [
    line(stroke([left, y], [right, y], 3, 0.004)),
    line(
      through([
        [left, y - 7],
        [left + 1, y + 7],
      ]),
    ),
    line(
      through([
        [right, y - 7],
        [right - 1, y + 7],
      ]),
    ),
    word(
      [(left + right) / 2, y - 7],
      `${font} ${fontWeight}, ${String(Math.round(parseFloat(fontSize)))} px`,
    ),
  ].join('')
}

const button = ({ right, top, bottom }: Edges, hand: number) => {
  const x = right + 16
  const middle = (top + bottom) / 2 - 3
  const end = (y: number) =>
    line(
      through([
        [x - 7, y],
        [x + 7, y],
      ]),
    )
  return [
    line(stroke([x, top], [x, bottom], 5, 0.01)),
    end(top),
    end(bottom),
    ...[String(Math.round(bottom - top)), 'same cut as the', 'stripe on his face'].map((text, i) =>
      word([x + 14, middle + 21 * hand * i], text, 'start'),
    ),
  ].join('')
}

/** How the mark is built: its middle, its ring, and how far the stripes lean. */
const mark = ({ left, top, bottom }: Edges) => {
  const radius = (bottom - top) / 2
  const [x, y] = [left + radius, top + radius]
  const far = radius + 10
  const lean: Point = [Math.sin(42 * DEGREE), Math.cos(42 * DEGREE)]
  return [
    line(
      through([
        [x - far, y],
        [x + far, y],
      ]) +
        through([
          [x, y - far],
          [x, y + far],
        ]),
      'thin',
    ),
    line(
      through([
        [x, y],
        [x + lean[0] * (radius + 16), y + lean[1] * (radius + 16)],
      ]),
      'gold',
    ),
    word([x + radius * 0.95, y + radius + 21], '42°'),
  ].join('')
}

/** `hand`: how large the hand writes. */
export const measures = (hero: HTMLElement, hand: number) => {
  const box = hero.getBoundingClientRect()
  const edges = (selector: string) =>
    edgesIn(box, find(hero, selector, Element).getBoundingClientRect())
  const heading = find(hero, 'h1', Element)
  const sky = edges('#sky svg')
  const size = [sky.right - sky.left, sky.bottom - sky.top].map((v) => String(Math.round(v)))
  const isWide = box.width > 700
  return [
    isWide ? title(heading, edgesIn(box, wordsOf(heading))) : '',
    isWide ? button(edges('.cta'), hand) : '',
    word([(sky.left + sky.right) / 2, sky.bottom + 25], size.join(' × ')),
    mark(edges('.brand .lines')),
  ].join('')
}
