import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { clamp } from '../numbers.ts'
import type { Light } from '../sloth/types.ts'
import { skyAt } from './astronomy.ts'
import { createClock } from './clock.ts'
import { createDaylight } from './daylight.ts'
import { createPaintings } from './paintings.ts'

type Seen = ReturnType<typeof skyAt>

const NONE = '#0000'

const part = (value: number) => clamp(value, 0, 1)

/** Rounded to a step nobody can see, so that a style is written only when there is something to see. */
const snap = (value: number, step = 0.05) => Number((Math.round(value / step) * step).toFixed(3))

const rgb = (red: number, green: number, blue: number, alpha: number) =>
  markup`rgb(${Math.round(red)} ${Math.round(green)} ${Math.round(blue)}/${snap(part(alpha), 0.02)})`

/** 700 stars around the pole of the sky, each a shadow of one dot, always the same ones. */
const stars = () =>
  Array.from({ length: 700 }, (_, i) => {
    const turn = ((((i * 137.508) % 225) - 110) * Math.PI) / 180
    const far = 60 + (((i * 7919) % 1000) / 1000) * 60
    const [x, y] = [(Math.cos(turn) * far).toFixed(1), (Math.sin(turn) * far).toFixed(1)]
    const small = i % 5 ? 0 : 0.05
    const shine = (0.35 + ((i * 31) % 10) / 15).toFixed(2)
    return markup`${x}em ${y}em 0 ${i % 17 ? small : 0.1}em rgb(255 255 255/${shine})`
  }).join()

/** How dark the painted forest gets while the sun is low. */
const dusk = ({ sun }: Seen) => snap(0.3 * part(1 - sun.height / 10), 0.02)

/** Sun, moon and stars, as sky.css reads them. */
const bodies = ({ sun, moon, lit, moonTurn, moonSize, starsTurn }: Seen) => ({
  '--sx': snap(sun.x),
  '--sy': snap(sun.y),
  '--sh': Math.round(48 - 30 * part(1 - sun.height / 10)),
  '--sd': snap(Math.max(0, 33 - sun.y) * 0.5647, 0.5),
  '--mx': snap(moon.x),
  '--my': snap(moon.y),
  '--md': snap(Math.max(0, 34 - moon.y) * 0.5647, 0.5),
  '--r': markup`${Math.round(moonTurn)}deg`,
  '--k': snap(moonSize, 0.005),
  '--low': snap(part(1 - moon.height / 12) * 0.7),
  '--lit': snap(0.25 + 0.75 * lit),
  '--es': snap(0.05 + 0.16 * (1 - lit), 0.01),
  '--st': snap(starsTurn, 0.1),
  '--so': snap(moon.height > 0 ? 1 - 0.75 * lit : 1),
})

/** The colours of the horizon and of the mist by night. */
const nightAir = ({ moon, lit }: Seen) => {
  const shine = moon.height > 0 ? lit : 0
  const before = moon.ahead && moon.height < 40
  return {
    '--n': 0,
    '--hz': NONE,
    '--cool': 0,
    '--lx': snap(moon.x, 0.5),
    '--mc': before ? rgb(190, 211, 232, shine * (0.3 + 0.4 * part(moon.height / 25))) : NONE,
    '--mf': rgb(170, 195, 225, shine * (before ? 0.08 : 0.2)),
  }
}

/** The colours of the horizon and of the mist by day. */
const dayAir = (seen: Seen) => {
  const { sun } = seen
  const low = part(1 - sun.height / 20)
  return {
    '--n': dusk(seen),
    '--hz': sun.ahead
      ? rgb(255, 172, 118, 0.85 * low)
      : rgb(238, 150, 178, 0.75 * part(1 - sun.height / 12)),
    '--cool': snap(sun.ahead ? 0.7 * part((sun.height - 22) / 30) : 0.7, 0.02),
    '--lx': snap(sun.x, 0.5),
    '--mc': sun.ahead ? rgb(255, 250 - 105 * low, 236 - 130 * low, 0.28 + 0.52 * low) : NONE,
    '--mf': sun.ahead ? NONE : rgb(255, 236 - 70 * low, 214 - 110 * low, 0.16 + 0.2 * low),
  }
}

/** The same light falls on the sloth, warm when the sun is low and pale under the moon. */
const lightOf = ({ sun, moon, lit }: Seen, night: boolean): Light => {
  const lamp = night ? moon : sun
  const warm = part(1 - lamp.height / 25)
  const moonlight = moon.height > 0 ? 0.55 * lit : 0
  const fine = (value: number) => snap(value, 0.01)
  return {
    from: [fine(lamp.falls[0]), fine(lamp.falls[1])],
    power: fine(night ? moonlight : 0.85 * part(sun.height / 4 + 0.4)),
    colour: night ? [1, 0.96, 1.1] : [1, fine(1 - 0.28 * warm), fine(1 - 0.6 * warm)],
  }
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
  find(hero, '.stars', HTMLElement).style.boxShadow = stars()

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

  const look = () => {
    const { time, hour, night } = clock.read(daylight.isNight())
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
    if (!night) {
      need('day')
    }
    shine(night, lightOf(seen, night))
  }
  const daylight = createDaylight(signal, asked.has('sky') || clock.isFast, look)

  const tick = () => {
    if (signal.aborted) {
      return
    }
    look()
    if (clock.isFast) {
      requestAnimationFrame(tick)
    } else {
      setTimeout(tick, 5000)
    }
  }
  tick()
  return {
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
