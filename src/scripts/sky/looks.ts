// How the sky looks at a moment: the values sky.css reads, and the light that falls on the sloth.
import { markup } from '../markup.ts'
import { clamp, snap } from '../numbers.ts'
import type { Light } from '../sloth/types.ts'
import type { skyAt } from './astronomy.ts'

type Seen = ReturnType<typeof skyAt>

const NONE = '#0000'

const part = (value: number) => clamp(value, 0, 1)

const rgb = (red: number, green: number, blue: number, alpha: number) =>
  markup`rgb(${Math.round(red)} ${Math.round(green)} ${Math.round(blue)}/${snap(part(alpha), 0.02)})`

/** How dark the painted forest gets while the sun is low. */
export const dusk = ({ sun }: Seen) => snap(0.3 * part(1 - sun.height / 10), 0.02)

/** Sun and moon, as sky.css reads them. */
export const bodies = ({ sun, moon, lit, moonTurn, moonSize }: Seen) => ({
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
  '--so': snap(moon.height > 0 ? 1 - 0.75 * lit : 1),
})

/** The colours of the horizon and of the mist by night. */
export const nightAir = ({ moon, lit }: Seen) => {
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
export const dayAir = (seen: Seen) => {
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
