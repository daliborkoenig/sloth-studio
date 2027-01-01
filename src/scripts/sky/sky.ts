import moonFace from '../../assets/toon/moon.webp'
import { find } from '../find.ts'
import { approach, clamp, snap } from '../numbers.ts'
import type { Part } from '../page/loop.ts'
import type { Light } from '../sloth/types.ts'
import { skyAt, type Seen } from './astronomy.ts'
import { createClock } from './clock.ts'
import { createClouds } from './clouds.ts'
import { createDaylight } from './daylight.ts'
import { bodies, dayAir, eveningShare, lightOf, litPart, nightAir } from './looks.ts'
import { createPaintings } from './paintings.ts'
import { createRiver } from './river.ts'
import { createStars } from './starlight.ts'
import { visitorPlace } from './visitor.ts'
import { coverAt } from './weather.ts'

/** The moment the sky is drawn for, and what stands in it. `dark`: it is night then. */
export type Shown = {
  readonly time: number
  readonly dark: boolean
  readonly seen: Seen
}

/** Whether something round stands behind the letters themselves, line by line, or behind the logo: the box around words is much larger. */
const isBehind = (round: HTMLElement, word: Element) => {
  const { left, top, width, height } = round.getBoundingClientRect()
  const [x, y] = [left + width / 2, top + height / 2]
  const letters = document.createRange()
  letters.selectNodeContents(word)
  return [...letters.getClientRects()].some(
    (line) =>
      Math.hypot(x - clamp(x, line.left, line.right), y - clamp(y, line.top, line.bottom)) <
      round.offsetWidth * 0.55,
  )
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
  const place = visitorPlace()
  const clock = createClock(asked, place)
  const label = asked.has('at') || clock.isFast ? createLabel(hero, signal) : undefined
  const need = createPaintings()
  const lit = find(document, '#lit', SVGMaskElement)
  const moon = find(hero, '.moon', HTMLElement)
  const face = find(moon, '.moon-face', SVGImageElement)
  const sun = find(hero, '.sun', HTMLElement)
  const clouds = createClouds(hero)
  const river = createRiver(hero, signal)
  const words = hero.querySelectorAll('.brand, h1, .say p')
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

  /** How much of its light sun or moon gives, and how much it will: less behind a cloud. */
  let [clear, clears] = [1, 1]
  let light: Light | undefined
  const shineOn = () => {
    if (light) {
      shine(daylight.isNight(), { ...light, power: snap(light.power * clear, 0.01) })
    }
  }

  const look = () => {
    const { time, night, dark } = clock.read(daylight.isNight())
    daylight.set(night ? 'night' : 'day')
    label?.(time, clock.speed)
    const seen = skyAt(time, place)
    const shape = litPart(seen)
    if (known.get('lit') !== shape) {
      known.set('lit', shape)
      lit.innerHTML = shape
    }
    const low = eveningShare(seen)
    const cover = snap(coverAt(time), 0.02)
    const { cloud, ...air } = night ? nightAir(seen) : dayAir(seen)
    clouds.colour(cloud)
    put({
      '--e': low,
      ...bodies(seen),
      ...air,
      '--cover': cover,
    })
    // light letters cannot be read on a bright moon
    moon.classList.toggle('behind', night && [...words].some((word) => isBehind(moon, word)))
    if (night) {
      need('night')
      if (!face.hasAttribute('href')) {
        face.setAttribute('href', moonFace)
      }
      showStars(seen)
    } else {
      if (low > 0) {
        need('evening')
      }
      if (low < 1) {
        need('day')
      }
    }
    const lamp = dark ? moon : sun
    clears = clouds.cover(lamp, cover) ? 0.55 : 1
    light = lightOf(seen, dark)
    if (!shown) {
      clear = clears
    }
    shineOn()
    shown = { time, dark, seen }
    for (const hear of hears) {
      hear(shown)
    }
  }
  const daylight = createDaylight(asked.get('sky'), clock, look)

  const tick = () => {
    if (signal.aborted) {
      return
    }
    look()
    setTimeout(tick, 5000)
  }
  tick()
  // the words stand somewhere else then
  addEventListener('resize', look, { signal })
  /** The fast clock, on the whole page: the apps further down follow day and night too. */
  const fast: Part = {
    stage: document.documentElement,
    live: ({ step }) => {
      clock.run(step)
      look()
    },
  }
  /** The clouds go on, and the light fades softly when one comes before the sun. */
  const drifts: Part = {
    stage: hero,
    live: ({ step }) => {
      clouds.drift(step)
      if (Math.abs(clear - clears) > 0.01) {
        clear = approach(clear, clears, step, 0.8)
        shineOn()
      }
    },
  }
  /** The river is behind the whole page, as the forest is. */
  const flows: Part = {
    stage: document.documentElement,
    live: ({ step }) => {
      river.flow(step)
    },
  }
  return {
    parts: clock.isFast ? [fast, drifts, flows] : [drifts, flows],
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
