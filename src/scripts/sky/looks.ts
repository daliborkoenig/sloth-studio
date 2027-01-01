// How the sky looks at a moment: the values sky.css reads, and the light that falls on the sloth.
import { markup } from '../markup.ts'
import { clamp, snap } from '../numbers.ts'
import type { Light } from '../sloth/types.ts'
import { rise, type Seen } from './astronomy.ts'

const NONE = '#0000'
const DEGREE = Math.PI / 180

const part = (value: number) => clamp(value, 0, 1)

const rgb = (red: number, green: number, blue: number, alpha: number) =>
  markup`rgb(${Math.round(red)} ${Math.round(green)} ${Math.round(blue)}/${snap(part(alpha), 0.02)})`

/** How much of the evening's painting shows: all of it under 4 degrees (`openSky` has them too), nothing over 13. */
export const eveningShare = ({ sun }: Seen) => snap(part((13 - sun.height) / 9), 0.02)

/** Its light fades in so many steps, over so many degrees from the edge of its shadow. */
const [STEPS, FADE] = [8, 10]

/**
 * The lit part of the moon in a square of 1 by 1, on the right, as shapes that lie on each other: every one begins a little
 * further from the shadow, and together they make its edge soft. Its cusps stay sharp, and its round edge too.
 */
export const litPart = ({ apart }: Seen) => {
  const angle = Math.acos(apart) / DEGREE
  return Array.from({ length: STEPS }, (_, i) => {
    // a thin crescent has less room for it
    const edge = Math.cos((angle - (i / STEPS - 0.5) * Math.min(FADE, angle * 0.7)) * DEGREE)
    const shape = markup`M.5 0A.5 .5 0 0 1 .5 1A${Math.abs(edge) / 2} .5 0 0 ${edge < 0 ? 1 : 0} .5 0Z`
    return markup`<path d="${shape}" opacity="${1 / (STEPS - i)}"/>`
  }).join('')
}

/** Sun and moon, as sky.css reads them. */
export const bodies = ({ sun, moon, lit, grows, moonTurn, moonSize }: Seen) => ({
  '--sx': snap(sun.x),
  '--sy': snap(rise(sun.height), 0.002),
  '--sh': Math.round(46 - 24 * part(1 - sun.height / 12)),
  '--mx': snap(moon.x),
  '--my': snap(rise(moon.height), 0.002),
  '--r': markup`${Math.round(moonTurn)}deg`,
  '--k': snap(moonSize, 0.005),
  '--low': snap(part(1 - moon.height / 12) * 0.7),
  '--lit': snap(0.25 + 0.75 * lit),
  '--face': grows ? '0deg' : '180deg',
  '--so': snap(moon.height > 0 ? 1 - 0.75 * lit : 1),
})

/** The colours of the horizon and of the mist by night. */
export const nightAir = ({ moon, lit }: Seen) => {
  const shine = moon.height > 0 ? lit : 0
  const before = moon.height < 40
  return {
    '--hz': NONE,
    '--blue': 0,
    cloud: rgb(62 + 40 * shine, 74 + 42 * shine, 98 + 44 * shine, 1),
    '--lx': snap(moon.x, 0.5),
    '--mc': before ? rgb(190, 211, 232, shine * (0.3 + 0.4 * part(moon.height / 25))) : NONE,
    '--mf': rgb(170, 195, 225, shine * (before ? 0.08 : 0.2)),
  }
}

/** The colours of the horizon and of the mist by day. */
export const dayAir = (seen: Seen) => {
  const { sun } = seen
  const low = part(1 - sun.height / 20)
  return {
    '--hz': rgb(255, 172, 118, 0.85 * low),
    '--blue': snap(0.25 + 0.6 * part(sun.height / 18), 0.02),
    cloud: rgb(255, 255 - 62 * low, 255 - 96 * low, 1),
    '--lx': snap(sun.x, 0.5),
    '--mc': rgb(255, 250 - 105 * low, 236 - 130 * low, 0.7 * low),
    '--mf': NONE,
  }
}

/** The same light falls on the sloth, warm when the sun is low and pale under the moon. */
export const lightOf = ({ sun, moon, lit }: Seen, night: boolean): Light => {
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
