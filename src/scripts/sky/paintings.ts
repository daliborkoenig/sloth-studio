import { paintingsHere } from '../scenes.ts'

/** The names on `<html>` by which the style sheets know what has arrived, and what the page still waits for. */
const LIGHTS = {
  day: { here: 'dawn', waits: 'waits-day' },
  evening: { here: 'low', waits: 'waits-day' },
  night: { here: 'dusk', waits: 'waits-night' },
} as const

/**
 * Fetches a painting when some of it first shows; it then stays, so that it can fade out. Until it has arrived,
 * the forest of before stays. The style sheets hear of it only then: Chromium keeps a background that failed once
 * as failed. A painting that did not come is asked for again after five seconds, with the next look at the sky.
 */
export const createPaintings = () => {
  const { classList } = document.documentElement
  const onItsWay = new Set<string>()
  return (light: keyof typeof LIGHTS) => {
    const { here, waits } = LIGHTS[light]
    if (onItsWay.has(light) || classList.contains(here)) {
      return
    }
    onItsWay.add(light)
    // day and evening stand in for each other
    if (light === 'night' || !(classList.contains('dawn') || classList.contains('low'))) {
      classList.add(waits)
    }
    const image = new Image()
    image.onload = () => {
      classList.add(here)
      classList.remove(waits)
    }
    image.onerror = () => {
      setTimeout(() => onItsWay.delete(light), 5000)
    }
    image.src = paintingsHere()[light]
  }
}
