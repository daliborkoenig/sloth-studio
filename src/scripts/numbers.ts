/** Keeps a number between two others. */
export const clamp = (value: number, from: number, to: number) =>
  Math.max(from, Math.min(to, value))

/** Goes a part of the way, softly: after `time` seconds two thirds of it, however many steps that takes. */
export const approach = (from: number, to: number, step: number, time: number) =>
  from + (to - from) * (1 - Math.exp(-step / time))

/** Rounded to a step nobody can see, so that a style is written only when there is something to see. */
export const snap = (value: number, step = 0.05) =>
  Number((Math.round(value / step) * step).toFixed(3))

/** Between -0.5 and 0.5, and for one seed always the same. */
export const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 3.7) * 43_758.5453
  return value - Math.floor(value) - 0.5
}
