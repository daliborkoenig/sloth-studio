import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, luminance } from '../contrast.ts'

const tokens = new Map(
  [...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(
    ([, name = '', value = '']) => [name, value],
  ),
)

/** The colour a role stands for, by day or by night. */
const colour = (name: string, sky: 'day' | 'night'): number[] => {
  const value = tokens.get(name) ?? ''
  const [, day, night, only, hex] =
    /^(?:light-dark\(var\((.+?)\), var\((.+?)\)\)|var\((.+?)\)|#(\w+))$/.exec(value) ?? []
  const next = only ?? (sky === 'day' ? day : night)
  if (next) {
    return colour(next, sky)
  }
  if (!hex) {
    throw new Error(`${name} is not a colour this test can read: ${value}`)
  }
  const long = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
  return (long.match(/../g) ?? []).map((d) => parseInt(d, 16))
}

/** The see-through ground of the menu, over whatever is behind it: the darkest or the lightest there is. */
const glass = (sky: 'day' | 'night', behind: number) => {
  const share = Number(/--color-page\) (\d+)%/.exec(tokens.get('--color-glass') ?? '')?.[1]) / 100
  return colour('--color-page', sky).map((v) => v * share + behind * (1 - share))
}

// Words on the picture itself are measured in the browser, on the dots behind them.
describe.each(['day', 'night'] as const)('by %s', (sky) => {
  it.each([
    ['--color-text', '--color-page'],
    ['--color-text-soft', '--color-page'],
    ['--color-text', '--color-box'],
    ['--color-on-action', '--color-action'],
    ['--color-light', '--color-footer'],
    ['--color-dark', '--color-bright'], // the chat, both sides
    ['--color-light', '--color-dark'],
  ])('%s can be read on %s', (text, ground) => {
    const [a, b] = [luminance(colour(text, sky)), luminance(colour(ground, sky))]
    expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5)
  })

  it.each([0, 255])('the menu can be read over a picture as light as %i', (behind) => {
    const [a, b] = [luminance(colour('--color-text', sky)), luminance(glass(sky, behind))]
    expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5)
  })
})
