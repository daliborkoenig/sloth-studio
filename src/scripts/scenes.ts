// The places in Costa Rica he lies in front of: every visit shows one of them, chosen in the head of the page (`openSky`).
import bayDay from '../assets/scenes/bay-day.webp'
import bayEvening from '../assets/scenes/bay-evening.webp'
import bayNight from '../assets/scenes/bay-night.webp'
import riverDay from '../assets/scenes/river-day.webp'
import riverEvening from '../assets/scenes/river-evening.webp'
import riverNight from '../assets/scenes/river-night.webp'
import waterfallDay from '../assets/scenes/waterfall-day.webp'
import waterfallEvening from '../assets/scenes/waterfall-evening.webp'
import waterfallNight from '../assets/scenes/waterfall-night.webp'

/** Each in the light of the day, of a low sun, and of the night. scenes.css has the same pictures for the page. */
const PAINTINGS = {
  bay: { day: bayDay, evening: bayEvening, night: bayNight },
  waterfall: { day: waterfallDay, evening: waterfallEvening, night: waterfallNight },
  river: { day: riverDay, evening: riverEvening, night: riverNight },
} as const

export const SCENES = Object.keys(PAINTINGS)

/** The paintings of the scene that this visit shows. */
export const paintingsHere = () => {
  const { scene } = document.documentElement.dataset
  return scene === 'waterfall' || scene === 'river' ? PAINTINGS[scene] : PAINTINGS.bay
}
