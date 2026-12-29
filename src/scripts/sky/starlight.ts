import { snap } from '../numbers.ts'
import { readStars, shadows, starsIn, type Star } from './stars.ts'

/**
 * The stars, fetched with the first night. Until they are there the sky has none; when they do not come they are
 * asked for again after five seconds, with the next look at the sky.
 */
export const createStars = (element: HTMLElement) => {
  let stars: readonly Star[] = []
  let asked = false
  let turn = 0
  let drawn: number | undefined
  const draw = () => {
    if (stars.length > 0 && drawn !== turn) {
      drawn = turn
      element.style.boxShadow = shadows(starsIn(stars, turn))
    }
  }
  const load = async () => {
    const { STAR_PLACES } = await import('./star-places.ts')
    stars = readStars(STAR_PLACES)
    draw()
  }
  return (starsTurn: number) => {
    turn = snap(starsTurn, 0.1)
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
