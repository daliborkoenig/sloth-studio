import { find } from '../find.ts'
import { markup } from '../markup.ts'

/** The pictures in the strip of every scene. */
const PICTURES = 8

/**
 * The water glitters and flows as in old games: a strip of a few small pictures jumps from one to the next. It goes on
 * with the clouds, so that the sky is drawn once for both.
 */
export const createWater = (hero: HTMLElement) => {
  const water = find(hero, '.water', HTMLElement)
  const strip = find(water, 'i', HTMLElement)
  // scenes.css says how many seconds the strip takes; the waterfall has none, its water slides by on its own
  const takes = parseFloat(getComputedStyle(water).getPropertyValue('--water-takes'))
  let [passed, shown] = [0, 0]
  return {
    /** `isDrawn`: the sky is drawn anew anyway, and the water with it. */
    flow: (seconds: number, isDrawn: boolean) => {
      passed += seconds
      if (!isDrawn || Number.isNaN(takes)) {
        return
      }
      const next = Math.floor((passed / takes) * PICTURES) % PICTURES
      if (next !== shown) {
        shown = next
        strip.style.translate = markup`0 ${(-100 * next) / PICTURES}%`
      }
    },
  }
}
