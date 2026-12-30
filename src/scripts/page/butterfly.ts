import { markup } from '../markup.ts'
import { approach, clamp } from '../numbers.ts'
import { HERO } from '../sloth/rigs.ts'
import type { Scene } from '../sloth/scene.ts'
import type { Point } from '../sloth/types.ts'
import type { Part } from './loop.ts'
import type { Pointer } from './pointer.ts'

/** The tip of his nose, in the painting of the first scene. */
const NOSE: Point = [1712, 234]
const [HEAD_X, HEAD_Y] = HERO.head
/** After so many milliseconds without a movement she comes to him. */
export const LANDS = 4800
/** Seconds until she is two thirds of the way to the pointer. */
export const FOLLOWS = 0.26

/** The butterfly follows the pointer; when that rests she sits down on his nose. */
export const createButterfly = (fly: SVGElement, hero: Element, sloth: Scene, pointer: Pointer) => {
  let at: Point | undefined
  const part: Part = {
    stage: hero,
    live: ({ now, step, rest }, { left, top, width, height }) => {
      const seconds = now / 1000
      const lands = rest > LANDS
      const mouse = pointer.at()
      const goal = (): Point => {
        if (lands) {
          const nose = sloth.point(NOSE)
          return [nose.x, nose.y]
        }
        if (mouse) {
          return [mouse[0] - left, mouse[1] - top]
        }
        const head = sloth.point([HEAD_X, HEAD_Y])
        return [
          head.x - width * 0.2 + Math.sin(seconds * 0.6) * width * 0.1,
          head.y - 120 * head.scale + Math.sin(seconds * 1.1) * 40,
        ]
      }
      const [toX, toY] = goal()
      const [fromX, fromY] = at ?? [width * 0.1, height * 0.55]
      const time = lands ? 0.7 : FOLLOWS
      const [x, y] = [approach(fromX, toX, step, time), approach(fromY, toY, step, time)]
      at = [x, y]
      const flutter = Math.min(1, Math.hypot(toX - x, toY - y) / 70 + (lands ? 0 : 0.4))
      const [right, below] = [
        x - 29 + Math.sin(seconds * 4.6) * 10 * flutter,
        y - 40 + Math.cos(seconds * 7) * 11 * flutter,
      ]
      const lean = clamp((toX - x) / 160, -1, 1) * 26
      fly.style.transform = markup`translate(${right}px,${below}px) rotate(${lean}deg)`
      fly.classList.toggle('sit', lands && flutter < 0.15)
    },
  }
  return {
    part,
    /** Where she is on the first scene, once she has flown. */
    at: () => at,
  }
}
