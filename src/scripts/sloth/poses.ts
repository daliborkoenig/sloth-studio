import { MOUTHS } from './mouth.ts'
import type { Pose } from './types.ts'

/** He looks straight ahead and nothing on him is bent: the painting as it was painted. */
export const REST: Pose = {
  x: 0,
  y: 0,
  eyeX: 0,
  eyeY: 0,
  tilt: 0,
  breath: 0,
  open: 1,
  happy: 0,
  sway: [0, 0, 0],
  mouth: MOUTHS.calm,
}

/** Where nothing may move he smiles. */
export const STILL: Pose = { ...REST, mouth: MOUTHS.smile }

/** `?pose=` draws every sloth in one of these without moving, for a look at it and for the tests. */
export const POSES: ReadonlyMap<string, Pose> = new Map([
  ['bent', { ...STILL, x: 0.9, y: 0.7, tilt: 0.085, breath: 1, sway: [2.4, -2.4, 2.4] }],
  ['left', { ...STILL, x: -0.9, y: -0.7, tilt: -0.085, breath: -1, sway: [-2.4, 2.4, -2.4] }],
  ['laugh', { ...STILL, mouth: MOUTHS.laugh, open: 0, happy: 1 }],
  ['yawn', { ...STILL, mouth: MOUTHS.yawn, open: 0 }],
])
