import { approach, clamp } from '../numbers.ts'
import { mix, MOUTHS } from './mouth.ts'
import type { Mouth, Point, Pose } from './types.ts'

/** How long he does something, in milliseconds. */
const [LAUGH, YAWN, BLINK] = [1700, 2300, 240]
/** After how long without a movement he yawns, and then sleeps. */
export const TIRED = 7000
export const ASLEEP = 9600
/** How fast he is: seconds until his eyes and his head are two thirds there, and how fast breath and paws swing. */
export const PACE = {
  eyes: 0.09,
  head: 0.55,
  breath: 1.9,
  breathAsleep: 1.2,
  paws: [0.9, 0.8, 1.05],
} as const

export type Character = {
  /** Where he looks, from -1 to 1 to each side, while nothing else keeps him busy. */
  readonly looksAt: (now: number) => Point
  /** He dozes off when nobody moves; otherwise he has something to do. */
  readonly sleeps?: boolean
  readonly mouth?: Mouth
}

export type Moment = {
  /** The page's clock, in milliseconds. */
  readonly now: number
  /** Seconds since the picture before. */
  readonly step: number
  /** Milliseconds since the visitor last moved. */
  readonly rest: number
}

/** His little brain: he looks around, blinks, yawns, dozes off, and laughs when someone tickles him. */
export const createMood = ({
  born,
  looksAt,
  sleeps = false,
  mouth = MOUTHS.calm,
}: Character & { readonly born: number }) => {
  let since = born
  let laughed = -Infinity
  let yawned = -Infinity
  let blinks = 2500
  let asleep = false
  let drowsy = 0
  // both go on from where they are, or he would jerk when he falls asleep and when he laughs
  let breathed = 0
  let lively = 1

  const laugh = (now: number) => {
    laughed = now
    since = now
    asleep = false
  }

  const mouthAt = (now: number, breath: number) => {
    if (now - laughed < LAUGH) {
      return mix(MOUTHS.laugh, MOUTHS.smile, 0.25 + 0.25 * Math.sin((now / 1000) * 16))
    }
    if (now - yawned < YAWN) {
      const wide = Math.sin(((now - yawned) / YAWN) * Math.PI) ** 0.7
      return mix(MOUTHS.sleep, MOUTHS.yawn, wide)
    }
    return asleep ? mix(MOUTHS.sleep, MOUTHS.snore, Math.max(0, breath)) : mouth
  }

  /** How he holds himself a moment later. */
  const live = (pose: Pose, { now, step, rest }: Moment) => {
    const seconds = now / 1000
    const quiet = Math.min(rest, now - since)
    if (quiet < 300) {
      asleep = false
    }
    // once in every rest
    if (sleeps && quiet > TIRED && quiet < ASLEEP && now - yawned > quiet) {
      yawned = now
    }
    if (sleeps && quiet > ASLEEP) {
      asleep = true
    }
    if (now > blinks + BLINK) {
      blinks = now + 2200 + Math.random() * 3800
    }
    const laughing = now - laughed < LAUGH
    const yawning = now - yawned < YAWN
    drowsy = approach(drowsy, asleep ? 1 : 0, step, asleep ? 0.8 : 0.25)
    breathed += step * (asleep ? PACE.breathAsleep : PACE.breath)
    lively = approach(lively, laughing ? 2.4 : 1, step, 0.12)

    const awake = (): Point => (yawning ? [0, -0.5] : looksAt(now))
    const [toX, toY] = asleep ? [0, 0.8] : awake()
    const far = Math.max(1, Math.hypot(toX, toY))
    const x = approach(pose.x, toX, step, PACE.head)
    const breath = Math.sin(breathed)
    const shaking = laughing ? Math.sin(seconds * 13) * 0.035 : 0
    const swing = (speed: number, ahead: number) => Math.sin(seconds * speed + ahead) * lively
    const blink = now > blinks ? Math.sin(((now - blinks) / BLINK) * Math.PI) : 0
    const shut = Math.max(drowsy, blink, yawning ? 0.92 : 0, laughing ? 1 : 0)
    const next: Pose = {
      x,
      y: approach(pose.y, toY, step, PACE.head),
      eyeX: approach(pose.eyeX, clamp((toX / far) * 1.5, -1, 1), step, PACE.eyes),
      eyeY: approach(pose.eyeY, clamp((toY / far) * 1.4, -1, 1), step, PACE.eyes),
      tilt: approach(pose.tilt, shaking + (asleep ? 0.05 : x * 0.03), step, 0.12),
      breath,
      open: approach(pose.open, 1 - shut, step, 0.045),
      happy: laughing ? 1 : 0,
      sway: [swing(PACE.paws[0], 0), swing(PACE.paws[1], 1.4), swing(PACE.paws[2], 3)],
      mouth: mix(pose.mouth, mouthAt(now, breath), approach(0, 1, step, laughing ? 0.05 : 0.13)),
    }
    return { pose: next, asleep }
  }

  return { laugh, live }
}
