import day from '../../assets/toon/day.webp'
import night from '../../assets/toon/night.webp'

/** The painted forest by day and by night, with the names on `<html>` the style sheets know them by. */
const PAINTINGS = {
  day: { picture: day, here: 'dawn', waits: 'waits-day' },
  night: { picture: night, here: 'dusk', waits: 'waits-night' },
} as const

/**
 * Fetches a painting when some of it first shows; it then stays, so that it can fade out. Until it has arrived,
 * the forest of before stays. The style sheets hear of it only then: Chromium keeps a background that failed once
 * as failed. A painting that did not come is asked for again after five seconds, with the next look at the sky.
 */
export const createPaintings = () => {
  const { classList } = document.documentElement
  const onItsWay = new Set<string>()
  return (sky: keyof typeof PAINTINGS) => {
    const { picture, here, waits } = PAINTINGS[sky]
    if (onItsWay.has(sky) || classList.contains(here)) {
      return
    }
    onItsWay.add(sky)
    classList.add(waits)
    const image = new Image()
    image.onload = () => {
      classList.add(here)
      classList.remove(waits)
    }
    image.onerror = () => {
      setTimeout(() => onItsWay.delete(sky), 5000)
    }
    image.src = picture
  }
}
