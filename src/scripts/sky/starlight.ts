import type { Seen } from './astronomy.ts'
import { readStars, shadows, starsIn, type Star } from './stars.ts'

/**
 * The stars, fetched with the first night. Until they are there the sky has none; when they do not come they are
 * asked for again after five seconds, with the next look at the sky.
 */
export const createStars = (element: HTMLElement) => {
  let stars: readonly Star[] = []
  let asked = false
  let seen: Seen | undefined
  let drawn = ''
  const draw = () => {
    // a tenth of a degree nobody can see
    const turn = seen && `${seen.starsTurn.toFixed(1)} ${String(seen.view)}`
    if (seen && turn && stars.length > 0 && drawn !== turn) {
      drawn = turn
      element.style.boxShadow = shadows(starsIn(stars, seen))
    }
  }
  const load = async () => {
    const { STAR_PLACES } = await import('./star-places.ts')
    stars = readStars(STAR_PLACES)
    draw()
  }
  return (now: Seen) => {
    seen = now
    draw()
    if (!asked) {
      asked = true
      load().catch(() => {
        setTimeout(() => {
          asked = false
        }, 5000)
      })
    }
  }
}
