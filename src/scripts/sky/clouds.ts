import { markup } from '../markup.ts'
import { noise } from '../numbers.ts'

/** The addresses of all shapes. Only those a visit shows are fetched. */
const SHAPES = Object.values(
  import.meta.glob<string>('../../assets/toon/cloud-*.webp', { eager: true, import: 'default' }),
)

/** The shapes in an order by chance: another one in every minute, and for one minute always the same. */
const mixed = () => {
  const visit = Math.floor(Date.now() / 60_000) % 10_007
  return SHAPES.map((shape, i) => ({ shape, place: noise(visit + i * 0.37) }))
    .sort((a, b) => a.place - b.place)
    .map(({ shape }) => shape)
}

/** Whether two things on the page lie on each other. */
const touch = (one: Element, other: Element) => {
  const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()]
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

/** The picture of a cloud in the colour of the light, as an address of its own. */
const inColour = async (picture: string, colour: string) => {
  const image = new Image()
  image.src = picture
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser cannot colour a cloud')
  }
  context.drawImage(image, 0, 0)
  context.globalCompositeOperation = 'multiply'
  context.fillStyle = colour
  context.fillRect(0, 0, canvas.width, canvas.height)
  // only the cloud stays, with its soft edge
  context.globalCompositeOperation = 'destination-in'
  context.drawImage(image, 0, 0)
  return canvas.toDataURL()
}

/** They begin so far left of the window, and go so far, in hundredths of its width. */
const [BEFORE, WAY] = [30, 130]

/**
 * How far the fastest cloud goes in one little step, in dots of the page. Nobody sees half a dot; smaller steps would
 * cost a slow computer many of its pictures, because each one draws the sky anew.
 */
const STEP = 0.45

/** The clouds, which drift from left to right. Which of them there are, the style sheet knows from `--cover`. */
export const createClouds = (hero: HTMLElement) => {
  const clouds = [...hero.querySelectorAll<HTMLElement>('.cloud')].map((cloud) => {
    const read = (name: string) => parseFloat(cloud.style.getPropertyValue(name))
    return { cloud, from: read('--from'), at: read('--at'), takes: read('--takes') }
  })
  const fastest = WAY / 100 / Math.min(...clouds.map(({ takes }) => takes))
  // no shape twice in one sky
  const shapes = mixed().slice(0, clouds.length)
  let [passed, drawn] = [0, 0]
  let [wanted, shown] = ['', '']
  let isAtWork = false
  /** One colour after the other: where the light changes faster than that, the ones between are left out. */
  const paint = async () => {
    isAtWork = true
    try {
      while (shown !== wanted) {
        const next = wanted
        const pictures = await Promise.all(shapes.map((picture) => inColour(picture, next)))
        for (const [i, { cloud }] of clouds.entries()) {
          cloud.style.backgroundImage = markup`url(${pictures[i] ?? ''})`
        }
        shown = next
      }
    } finally {
      isAtWork = false
    }
  }
  return {
    /**
     * Gives them the colour of the light: when it changes, and not in the style sheet, which would mix it anew at every
     * little step. Clouds whose pictures did not come are coloured at the next look.
     */
    colour: (next: string) => {
      wanted = next
      if (!isAtWork && shown !== wanted) {
        paint().catch(() => {})
      }
    },
    /**
     * Whether one of them stands before the sun or the moon, when so much of the sky is covered. Asked of the weather and
     * not of the style: there a cloud that has just gone is still fading. sky.css shows them by the same rule.
     */
    cover: (lamp: Element, covered: number) =>
      clouds.some(({ cloud, from }) => (covered - from) * 5 > 0.5 && touch(lamp, cloud)),
    drift: (seconds: number) => {
      passed += seconds
      if ((passed - drawn) * fastest * innerWidth < STEP) {
        return
      }
      drawn = passed
      for (const { cloud, at, takes } of clouds) {
        const x = ((at + BEFORE + (passed / takes) * WAY) % WAY) - BEFORE
        cloud.style.translate = markup`${x}vw 0`
      }
    },
  }
}
