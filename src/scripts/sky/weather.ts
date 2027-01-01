// The weather over the forest. Made up, but for one moment always the same: some days are clear and some are cloudy.
import { noise } from '../numbers.ts'

/** It changes slowly: from one of these to the next, in milliseconds. */
const SPELL = 9 * 3_600_000

/** How much of the sky is covered, from 0 to 1. */
export const coverAt = (time: number) => {
  const spell = Math.floor(time / SPELL)
  const part = time / SPELL - spell
  const soft = part * part * (3 - 2 * part)
  return 0.5 + noise(spell) * (1 - soft) + noise(spell + 1) * soft
}
