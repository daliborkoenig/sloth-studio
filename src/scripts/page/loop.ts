import type { Moment } from '../sloth/moods.ts'
import { watchSpeed, type Quality } from './quality.ts'

/** Something that moves, and the element it moves on. */
export type Part = {
  readonly stage: Element
  /** One picture later; `box` is where the stage is on the screen. */
  readonly live: (moment: Moment, box: DOMRect) => void
  /** Instead of `live` while the stage is out of sight. */
  readonly away?: () => void
}

const isInSight = ({ top, bottom }: DOMRect) => bottom > -80 && top < innerHeight + 80

type Options = {
  readonly parts: readonly Part[]
  /** Where an element is on the screen. */
  readonly boxOf: (element: Element) => DOMRect
  readonly signal: AbortSignal
  /** How long the visitor has not moved. */
  readonly rest: (now: number) => number
  readonly coarsen: (quality: Quality) => void
}

/**
 * The one loop that moves everything. Here and nowhere else it is decided what does not move: all of it when it is
 * paused or in a hidden tab (the browser asks for no pictures there), and a part that is out of sight. Where the
 * visitor's system asks for less motion the loop is never started.
 */
export const startLoop = ({ parts, boxOf, signal, rest, coarsen }: Options) => {
  const root = document.documentElement
  const watch = watchSpeed(performance.now())
  /** When the last picture was; long ago after a break, which says nothing about the computer. */
  let last = -Infinity
  let paused = false
  let asked = false

  /** Asks for the next picture, once: a quick pause and play must not start a second loop. */
  const ask = () => {
    if (!asked) {
      asked = true
      requestAnimationFrame(step)
    }
  }
  const toggle = () => {
    paused = !paused
    root.classList.toggle('paused', paused)
    if (!paused) {
      last = -Infinity
      ask()
    }
  }
  const step = (now: number) => {
    asked = false
    if (paused || signal.aborted) {
      return
    }
    // a screen with more than 120 pictures a second
    if (now - last < 7.5) {
      ask()
      return
    }
    const verdict = watch(now, last)
    if (verdict === 'pause') {
      toggle()
    } else if (verdict) {
      coarsen(verdict)
    }
    const moment = { now, step: Math.min(0.05, (now - last) / 1000), rest: rest(now) }
    last = now
    // all are asked before the first one moves: a question after a movement makes the browser lay out the page again
    const boxes = parts.map(({ stage }) => boxOf(stage))
    boxes.forEach((box, i) => {
      if (isInSight(box)) {
        parts[i]?.live(moment, box)
      } else {
        parts[i]?.away?.()
      }
    })
    ask()
  }

  addEventListener(
    'visibilitychange',
    () => {
      last = -Infinity
    },
    { signal },
  )
  signal.addEventListener('abort', () => {
    root.classList.remove('paused')
  })
  ask()
  return { toggle }
}
