import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { approach, clamp } from '../numbers.ts'
import { HERO } from '../sloth/rigs.ts'
import type { Scene } from '../sloth/scene.ts'
import type { Point } from '../sloth/types.ts'
import { write } from '../write.ts'
import { BUTTERFLIES, drawButterfly, type Butterfly } from './butterflies.ts'
import type { Part } from './loop.ts'
import type { Pointer } from './pointer.ts'
import { inSpace, wingOf, type Look } from './wings.ts'

/**
 * Where it sits down, one after the other, in the numbers of his painting: the left twig, his back, the other twig. Never on
 * his face. On a narrow window the twigs are out of sight.
 */
const PLACES: readonly Point[] = [
  [1231, 46],
  [2100, 106],
  [1371, 66],
]
/** For how many milliseconds it stays there. */
const STAYS = 15_000
const [HEAD_X, HEAD_Y] = HERO.head
/** After so many milliseconds without a movement it sits down. */
export const LANDS = 4800
/** Seconds until it is two thirds of the way to the pointer. */
export const FOLLOWS = 0.3
/** How long its feet are, in the numbers of its drawing, which is 100 wide. */
const LEGS = 8

const between = (from: number, to: number) => from + Math.random() * (to - from)
const wave = (part: number) => Math.cos(part * 2 * Math.PI)

/** Every visit has another one, or the one the address asks for with `?butterfly=`. */
const choose = (): Butterfly => {
  const asked = new URLSearchParams(location.search).get('butterfly')
  const all = Object.entries(BUTTERFLIES)
  const [, chosen = BUTTERFLIES.morpho] =
    all.find(([name]) => name === asked) ?? all[Math.floor(Math.random() * all.length)] ?? []
  return chosen
}

/** The parts of the drawing, and how to turn all of it. */
const createBody = (fly: SVGElement, kind: Butterfly) => {
  fly.innerHTML = drawButterfly(kind)
  const part = (name: string) => find(fly, `#fly-${name}`, SVGElement)
  const [legs, tail, chest, feelers] = [part('legs'), part('tail'), part('chest'), part('feelers')]
  const wings = [part('far'), part('near')].map((wing) => ({
    wing,
    faces: [...wing.children].filter((face) => face instanceof SVGElement),
    shows: -1,
  }))
  return (look: Look, raised: number, feet: number) => {
    const space = inSpace(look)
    const at = (along: number, up: number, out = 0) => {
      const [x, y] = space(along, up, out)
      return markup`${x} ${y}`
    }
    const both = [wingOf(look, 1, raised), wingOf(look, -1, raised)].sort((a, b) => a.near - b.near)
    for (const [i, { matrix, isUpper }] of both.entries()) {
      const slot = wings[i]
      const [a, b, c, d] = matrix
      const shows = isUpper ? 0 : 1
      if (!slot) {
        continue
      }
      write(slot.wing, 'transform', markup`matrix(${a} ${b} ${c} ${d} 0 0)`)
      if (slot.shows !== shows) {
        slot.shows = shows
        for (const [k, face] of slot.faces.entries()) {
          face.style.display = k === shows ? '' : 'none'
        }
      }
    }
    // the tail goes against the wings
    const hangs = -3 - (raised - 20) / 20
    write(tail, 'd', `M${at(-21, hangs)}Q${at(-9, -2)} ${at(0, 0)}`)
    write(chest, 'd', `M${at(-3, 0)}L${at(10, 1)}`)
    write(
      feelers,
      'd',
      `M${at(12, 2, 1)}Q${at(19, 7, 2)} ${at(26, 11, 7)}M${at(12, 2, -1)}Q${at(19, 8, -2)} ${at(26, 12, -7)}`,
    )
    // it stands on four legs; in the air they are drawn in. They reach down whatever way it is turned
    const leg = (along: number, out: number, step: number) => {
      const [x, y] = space(along, -2, out)
      return markup`M${x} ${y}L${x + step * feet} ${LEGS * feet + y * (1 - feet)}`
    }
    write(legs, 'd', leg(6, 2, 3) + leg(5, -2, 2) + leg(1, 2, -2) + leg(0, -2, -3))
  }
}

/**
 * It flies as real ones do: a few beats and a short glide, never straight, and its body goes up and down with every beat. How
 * far the wings go, that down takes longer than up, and how the body tips with them was measured on real ones; the beat is
 * slower, because on a screen that looks more real. When the pointer rests it sits down near him, on its feet, and folds its
 * wings.
 */
export const createButterfly = (fly: SVGElement, hero: Element, sloth: Scene, pointer: Pointer) => {
  const kind = choose()
  const turnTo = createBody(fly, kind)
  let at: Point | undefined
  let [speedX, speedY] = [0, 0]
  /** Where in a beat it is: from 0, wings up, down and back to 1. How many beats are left until it glides, and for how long. */
  let beat = 0
  let [beatsLeft, glides, glide] = [5, 0, 0]
  let pace = 1
  /** It never aims straight at its goal: how far beside it, and for how long still. */
  let [asideX, asideY, aside] = [0, 0, 0]
  /** Since when it sits, in seconds; undefined in the air. And where. */
  let sits: number | undefined
  let seat = -1
  let feet = 0
  let [turn, nose] = [30, 20]

  const part: Part = {
    stage: hero,
    live: ({ now, step, rest }, { left, top, width, height }) => {
      const head = sloth.point([HEAD_X, HEAD_Y])
      // as large as it would be beside him; on a small screen a little larger, or nobody would see it
      const size = Math.max(36, 100 * head.scale) * kind.size
      const unit = size / 100
      const seconds = now / 1000
      const seen = PLACES.map((place, i) => ({ ...sloth.point(place), i })).filter(
        ({ x }) => x > 30 && x < width - 30,
      )
      const place =
        rest > LANDS ? seen[Math.floor((rest - LANDS) / STAYS) % seen.length] : undefined
      let [x, y] = at ?? [-size, height * 0.5]

      if (sits !== undefined && place?.i !== seat) {
        // its legs push it off before the first beat
        sits = undefined
        ;[speedY, beat, beatsLeft, glides] = [-5 * size, 0, 6, 0]
        speedX = (turn < 90 ? 1 : -1) * size
      }

      let raised: number
      if (sits !== undefined && place) {
        sits += step
        ;[x, y] = [place.x, place.y]
        // it folds its wings with a few smaller and smaller beats, and now and then it opens them in the sun
        const settles = 50 * Math.exp(-sits * 3.2) * (0.5 - 0.5 * wave(sits * 4))
        const cycle = (sits + 2) % 7.5
        const suns = sits > 2 && cycle < 3.2 ? 0.5 - 0.5 * wave(cycle / 3.2) : 0
        raised = 84 - settles - (84 - kind.opens) * suns
        nose = approach(nose, 12, step, 0.12)
        turn = approach(turn, turn < 90 ? 24 : 156, step, 0.2)
      } else {
        const mouse = pointer.at()
        const free: Point = mouse
          ? [mouse[0] - left, mouse[1] - top]
          : [
              head.x - width * 0.2 + Math.sin(seconds * 0.6) * width * 0.1,
              head.y - 120 * head.scale + Math.sin(seconds * 1.1) * 40,
            ]
        aside -= step
        if (aside < 0) {
          aside = between(0.35, 1)
          ;[asideX, asideY] = [between(-0.9, 0.9) * size, between(-0.7, 0.6) * size]
        }
        // to a seat it comes from above
        const away = place ? Math.hypot(place.x - x, place.y - y) : Infinity
        const near = clamp(1 - away / (size * 3), 0, 1)
        const [toX, toY] = place
          ? [
              place.x + asideX * (1 - near) ** 2,
              place.y -
                Math.min(Math.abs(place.x - x) * 0.7, size * 1.6) +
                asideY * (1 - near) ** 2,
            ]
          : [free[0] + asideX, free[1] + asideY]
        const time = place ? 0.55 : FOLLOWS
        const fastest = place ? size * 9 : size * 26
        const wants = Math.hypot(toX - x, toY - y) / time
        // at the end not slower and slower, or it would never arrive
        const share =
          Math.min(1, fastest / (wants || 1)) * (place ? Math.max(1, size / (wants || 1)) : 1)
        speedX = approach(speedX, ((toX - x) / time) * share, step, 0.14)
        speedY = approach(speedY, ((toY - y) / time) * share, step, 0.14)
        x += speedX * step
        y += speedY * step
        if (place && away < Math.max(3, size * 0.09)) {
          sits = 0
          seat = place.i
          ;[x, y] = [place.x, place.y]
        }

        const speed = Math.hypot(speedX, speedY)
        glides -= step
        if (glides <= 0) {
          // faster when it is in a hurry, and no beat is like the one before
          beat += step * kind.beats * pace * (1 + 0.5 * clamp(speed / (size * 12), 0, 1))
        }
        if (beat >= 1) {
          beat %= 1
          beatsLeft -= 1
          pace = between(0.86, 1.15)
          if (beatsLeft <= 0) {
            beatsLeft = Math.round(between(3, 8))
            glides = near > 0 || speed > size * 8 ? 0 : between(0.25, 0.65)
          }
        }
        glide = approach(glide, glides > 0 ? 1 : 0, step, 0.06)
        // down takes longer than up
        const stroke = beat < 0.58 ? (beat / 0.58) * 0.5 : 0.5 + ((beat - 0.58) / 0.42) * 0.5
        raised = (20 + 60 * wave(stroke)) * (1 - glide) + 16 * glide
        const climbs = clamp(-speedY / (size * 6), -1, 1)
        nose = 18 + 12 * wave(beat + 0.25) * (1 - glide) + 16 * climbs + 26 * near - 8 * glide
        // it turns to where it flies, over its front
        const aims = 90 - 62 * clamp(speedX / (size * 1.6), -1, 1)
        turn = approach(
          turn,
          Math.abs(speedX) > size * 0.5 ? aims : turn < 90 ? 32 : 148,
          step,
          0.16,
        )
        feet = near > 0.55 ? 1 : 0
      }
      at = [x, y]
      const stands = sits !== undefined
      // lowest in the middle of the downstroke, highest on the way up
      const bobs = stands ? 0 : 0.17 * size * wave(beat - 0.3) * (1 - glide)
      // on its feet it gives way a little
      const gives = sits === undefined ? 0 : 0.05 * size * Math.exp(-sits * 9) * wave(sits * 3)
      fly.style.transform = markup`translate(${x - 50}px,${y - 50 - (stands ? LEGS * unit : 0) + bobs + gives}px) scale(${unit})`
      turnTo({ turn, nose }, raised, stands ? 1 : feet * 0.8)
    },
  }
  return {
    part,
    /** Where it is on the first scene, once it has flown. */
    at: () => at,
  }
}
