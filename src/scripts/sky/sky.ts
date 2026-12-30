import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { snap } from '../numbers.ts'
import type { Part } from '../page/loop.ts'
import type { Light } from '../sloth/types.ts'
import { skyAt, type Seen } from './astronomy.ts'
import { createClock } from './clock.ts'
import { createDaylight } from './daylight.ts'
import { bodies, dayAir, dusk, lightOf, nightAir } from './looks.ts'
import { createPaintings } from './paintings.ts'
import { createStars } from './starlight.ts'

/** The moment the sky is drawn for, and what stands in it. `dark`: it is night at that hour. */
export type Shown = {
  readonly time: number
  readonly hour: number
  readonly dark: boolean
  readonly seen: Seen
}

/** With `?at` or `?speed` a small label shows the moment the sky is drawn for. */
const createLabel = (hero: HTMLElement, signal: AbortSignal) => {
  const label = document.createElement('p')
  label.className = 'when-sky pill corner'
  hero.append(label)
  signal.addEventListener('abort', () => {
    label.remove()
  })
  const written = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
  return (time: number, speed: number) => {
    const fast = speed > 1 ? `, ${String(speed)} times faster` : ''
    label.textContent = written.format(time) + fast
  }
}

/**
 * The sky over the forest, worked out for the visitor's clock every five seconds, and the switch between day and
 * night. `shine` hears of the light at every look.
 */
export const startSky = (
  hero: HTMLElement,
  signal: AbortSignal,
  shine: (night: boolean, light: Light) => void,
) => {
  const asked = new URLSearchParams(location.search)
  const clock = createClock(asked)
  const label = asked.has('at') || clock.isFast ? createLabel(hero, signal) : undefined
  const need = createPaintings()
  const lit = find(document, '#lit path', SVGPathElement)
  const showStars = createStars(find(hero, '.stars', HTMLElement))

  // written only when a value has changed, or the whole sky is painted anew at every look
  const known = new Map<string, string | number>()
  const put = (values: Record<string, string | number>) => {
    for (const [name, value] of Object.entries(values)) {
      if (known.get(name) !== value) {
        known.set(name, value)
        hero.style.setProperty(name, String(value))
      }
    }
  }

  const hears = new Set<(shown: Shown) => void>()
  let shown: Shown | undefined

  const look = () => {
    const { time, hour, night, dark } = clock.read(daylight.isNight())
    daylight.set(night ? 'night' : 'day')
    label?.(time, clock.speed)
    const seen = skyAt(time, hour)
    const { apart } = seen
    const edge = snap(Math.abs(apart) / 2, 0.005)
    lit.setAttribute('d', markup`M.5 0A.5 .5 0 0 1 .5 1A${edge} .5 0 0 ${apart < 0 ? 1 : 0} .5 0Z`)
    put({ ...bodies(seen), ...(night ? nightAir(seen) : dayAir(seen)) })
    if (night || dusk(seen) > 0) {
      need('night')
    }
    if (night) {
      showStars(seen.starsTurn)
    } else {
      need('day')
    }
    shine(night, lightOf(seen, dark))
    shown = { time, hour, dark, seen }
    for (const hear of hears) {
      hear(shown)
    }
  }
  const daylight = createDaylight(signal, asked.has('sky') || clock.isFast, look)

  const tick = () => {
    if (signal.aborted) {
      return
    }
    look()
    setTimeout(tick, 5000)
  }
  tick()
  /** The fast clock, on the whole page: the apps further down follow day and night too. */
  const fast: Part = {
    stage: document.documentElement,
    live: ({ step }) => {
      clock.run(step)
      look()
    },
  }
  return {
    parts: clock.isFast ? [fast] : [],
    /** Shows another time of the same day, in minutes since midnight; `undefined`: the visitor's clock again. */
    show: (minutes: number | undefined) => {
      clock.hold(minutes)
      look()
    },
    /** Hears of every look at the sky, and at once of the last one. */
    watch: (hear: (shown: Shown) => void) => {
      hears.add(hear)
      if (shown) {
        hear(shown)
      }
    },
    toggle: () => {
      if (clock.isFast) {
        clock.skipHalfDay()
        look()
      } else {
        daylight.toggle()
      }
    },
  }
}

export type Sky = ReturnType<typeof startSky>
