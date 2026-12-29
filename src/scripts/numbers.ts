/** Keeps a number between two others. */
export const clamp = (value: number, from: number, to: number) =>
  Math.max(from, Math.min(to, value))

/** Goes a part of the way, softly: after `time` seconds two thirds of it, however many steps that takes. */
export const approach = (from: number, to: number, step: number, time: number) =>
  from + (to - from) * (1 - Math.exp(-step / time))
