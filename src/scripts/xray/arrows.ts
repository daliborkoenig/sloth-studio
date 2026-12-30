// Where the notes stand around him, and what their arrows point at.
import { markup } from '../markup.ts'
import { clamp } from '../numbers.ts'
import type { View } from '../sloth/bend.ts'
import type { Box, Point } from '../sloth/types.ts'
import { placeIn } from './figures.ts'
import { arrow, line, word } from './hand.ts'
import { FLIES, PAWS } from './notes.ts'

/** What an arrow points at, and where a number stands instead where there is no room: beside it, not on it. */
const PLACES: Readonly<Record<string, { readonly tip: Point; readonly number: Point }>> = {
  eyes: { tip: [1604, 214], number: [1570, 150] },
  wait: { tip: [1650, 330], number: [1650, 395] },
  light: { tip: [2170, 118], number: [2130, 90] },
  bend: { tip: [2240, 182], number: [2225, 200] },
  breath: { tip: [2264, 316], number: [2264, 330] },
}
const PAW_PLACES: readonly Point[] = [
  [1553, 418],
  [1925, 428],
  [2162, 408],
]
/** His left and right end in his painting. */
const HIM = [1500, 2275] as const
/** The notes stand so far from the edge of the page, and so far from him. */
const [EDGE, GAP] = [28, 20]
/** Narrower than this no note can be read. */
const LEAST = 240

/** How much room there is beside him, on the left and on the right. */
const roomIn = ({ box, scale }: View, width: number) =>
  [box.x + HIM[0] * scale - EDGE - GAP, width - EDGE - (box.x + HIM[1] * scale) - GAP] as const

export const isRoomAround = (view: View, width: number) =>
  innerWidth >= 1200 && Math.min(...roomIn(view, width)) >= LEAST

/** Where each arrow starts: beside the title of its note. */
type Start = { readonly name: string; readonly from: Point; readonly isLeft: boolean }

/** Puts the notes around him, or under the first scene. The hand writes as large as the sheet is high. */
export const layNotes = (
  notes: HTMLElement,
  hero: HTMLElement,
  view: View,
  hand: number,
): readonly Start[] => {
  const { clientWidth: width, clientHeight: height } = hero
  const isAround = isRoomAround(view, width)
  notes.classList.toggle('around', isAround)
  notes.style.height = isAround ? markup`${height}px` : ''
  if (isAround) {
    const [left, right] = roomIn(view, width)
    notes.style.setProperty('--hand', String(hand))
    notes.style.setProperty('--room-left', markup`${Math.min(330, left) / hand}px`)
    notes.style.setProperty('--room-right', markup`${Math.min(330, right) / hand}px`)
  }
  const page = hero.getBoundingClientRect()
  return [...notes.querySelectorAll<HTMLElement>('[data-at]')].map((note) => {
    const title = (note.querySelector('b') ?? note).getBoundingClientRect()
    const isLeft = note.classList.contains('left')
    const x = isLeft ? title.right - page.left + 8 : title.left - page.left - 10
    return {
      name: note.dataset.at ?? '',
      from: [x, title.top - page.top + title.height * 0.55],
      isLeft,
    }
  })
}

/** Where words stand on the first scene, seen from its corner: nothing else is written over them. */
export const wordsOn = (hero: HTMLElement, notes: HTMLElement): readonly Box[] => {
  const page = hero.getBoundingClientRect()
  return [
    ...hero.querySelectorAll('header, .say > *, .tools, .day, .measures text'),
    ...notes.querySelectorAll('.note'),
  ].map((written) => {
    const { left, top, width, height } = written.getBoundingClientRect()
    return { x: left - page.left, y: top - page.top, width, height }
  })
}

/** What is written at the butterfly: on its right, on its left, or nothing where both are full. */
export const atButterfly = (
  [x, y]: Point,
  words: readonly Box[],
  [pageWidth, size]: readonly [number, number],
) => {
  const [width, height] = [size * 10.5, size * 2.2]
  const top = y - 14 - size
  const isFree = (left: number) =>
    left > 0 &&
    left + width < pageWidth &&
    words.every(
      (box) =>
        left + width < box.x ||
        left > box.x + box.width ||
        top + height < box.y ||
        top > box.y + box.height,
    )
  const side = [
    { at: x + 30, left: x + 30, anchor: 'start' as const },
    { at: x - 34, left: x - 34 - width, anchor: 'end' as const },
  ].find(({ left }) => isFree(left))
  return side
    ? FLIES.map((text, i) => word([side.at, y - 14 + i * size * 1.1], text, side.anchor)).join('')
    : ''
}

type Options = {
  readonly starts: readonly Start[]
  readonly view: View
  readonly width: number
  readonly isAround: boolean
  readonly star: Point | undefined
}

/** The arrows or the numbers of the notes, and the time of each paw on it. */
export const pointers = ({ starts, view, width, isAround, star }: Options) => {
  const paws = PAW_PLACES.map((at, i) => {
    const [x, y] = placeIn(view, at)
    return word([x, y + 16], PAWS[i] ?? '')
  })
  const signs = starts.map(({ name, from, isLeft }, i) => {
    const place = PLACES[name]
    const to = place ? placeIn(view, isAround ? place.tip : place.number) : star
    if (!to) {
      return ''
    }
    if (isAround) {
      return line(arrow(from, to, i * 7 + 11, isLeft ? -0.14 : 0.14))
    }
    const x = clamp(to[0], 16, width - 16)
    return (
      markup`<circle cx="${x}" cy="${to[1]}" r="12.5" class="number"/>` +
      word([x, to[1] + 6.5], String(i + 1), 'middle', 'digit')
    )
  })
  return [...signs, ...paws].join('')
}
