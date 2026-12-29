// The sleepy eyes of Sloth Studio, in place of the letters "o" of its name. Every measure is a share of the eye's height, 100.
// Colours: --eye-mask (ring and lid), --eye-white (the opening), --eye-pupil. On dark ground the mask gets a middle tone,
// so the eye keeps the same expression: light opening, dark pupil.
import { find } from './find.ts'
import { markup } from './markup.ts'
import { approach, clamp } from './numbers.ts'
import type { Part } from './page/loop.ts'
import type { Pointer } from './page/pointer.ts'
import { ASLEEP } from './sloth/moods.ts'

const NAME = 'sloth studio'
const FONT = '"Schibsted Grotesk"'
const WEIGHT = 600
/** The opening, the pupil, and how far that moves. */
const [OPEN, PUPIL, REACH] = [37, 13, 15]
/** Where the upper lid ends when he is awake: it covers three tenths of the opening. */
const LID = -OPEN + 2 * OPEN * 0.3
/** Where both lids meet when he sleeps. */
const SHUT = 7

const RING = '<path d="M-50 0A50 50 0 1 1 50 0A50 50 0 1 1 -50 0Z"/>'
const SMALL = '<path d="M-31.5 -5H31.5A32 32 0 0 1 -31.5 -5Z" fill="var(--eye-white)"/>'
const large = (id: string) =>
  markup`<clipPath id="${id}"><circle r="${OPEN + 2.5}"/></clipPath><circle r="${OPEN - 0.5}" fill="var(--eye-white)"/><g clip-path="url(#${id})"><circle class="pu" r="${PUPIL}" fill="var(--eye-pupil)"/></g><g clip-path="url(#${id})"><g class="up"><rect x="-40" y="-120" width="80" height="120"/></g><g class="lo"><rect x="-40" y="0" width="80" height="80"/></g></g><path class="arc" d="M-25 -5Q0 21 25 -5" fill="none" stroke="var(--eye-white)" stroke-width="8" stroke-linecap="round" display="none"/><circle r="${OPEN}" fill="none" stroke="var(--eye-mask)" stroke-width="3"/>`

/** The name as a drawing, each letter where the font puts it. `small`: the eyes are too small to move. */
const nameWithEyes = (small: boolean) => {
  const ruler = document.createElement('canvas').getContext('2d')
  if (!ruler) {
    throw new Error('This browser cannot measure letters')
  }
  ruler.font = `${String(WEIGHT)} 200px ${FONT}`
  const wide = (text: string) => ruler.measureText(text).width
  const o = ruler.measureText('o')
  const height = ruler.measureText('l').actualBoundingBoxAscent
  const radius = (o.actualBoundingBoxAscent + o.actualBoundingBoxDescent) / 2
  const middle = (o.actualBoundingBoxDescent - o.actualBoundingBoxAscent) / 2
  // the eye is a circle, the letter is not: what follows makes room
  const room = 2 * Math.max(0, radius - (o.actualBoundingBoxRight + o.actualBoundingBoxLeft) / 2)
  let push = 0
  const letters = Array.from(NAME).map((letter, i) => {
    const x = wide(NAME.slice(0, i + 1)) - wide(letter) + push
    if (letter === ' ') {
      return ''
    }
    if (letter !== 'o') {
      return markup`<text x="${x}" font-family='${FONT}' font-weight="${WEIGHT}" font-size="200" fill="currentColor">${letter}</text>`
    }
    push += room
    const eye = small ? SMALL : large(`open${String(i)}`)
    return markup`<g transform="translate(${x - o.actualBoundingBoxLeft + radius} ${middle}) scale(${radius / 50})"><g class="eye" fill="var(--eye-mask)">${RING}${eye}</g></g>`
  })
  return markup`<svg class="eyes" viewBox="0 ${-height - 8} ${Math.round(wide(NAME) + push)} ${Math.round(height + 16)}" role="img" aria-label="Sloth Studio">${letters.join('')}</svg>`
}

/** Moves one eye: `x` and `y` from -1 to 1, `sleep` from 0 to 1. */
const createEye = (eye: Element) => {
  const pupil = find(eye, '.pu', SVGCircleElement)
  const upper = find(eye, '.up', SVGGElement)
  const lower = find(eye, '.lo', SVGGElement)
  const arc = find(eye, '.arc', SVGPathElement)
  return (x: number, y: number, sleep: number) => {
    const shut = sleep > 0.82
    const [top, bottom] = [
      shut ? OPEN + 4 : LID + (SHUT - LID) * sleep,
      OPEN + (SHUT + 5.5 - OPEN) * sleep,
    ]
    pupil.setAttribute('cx', String(x * REACH))
    pupil.setAttribute('cy', String(LID + PUPIL * 0.92 + y * 6))
    arc.setAttribute('display', shut ? 'inline' : 'none')
    upper.setAttribute('transform', markup`translate(0 ${top})`)
    lower.setAttribute('transform', markup`translate(0 ${bottom})`)
  }
}

/** Draws the name once its font is there; without it the name stays as plain words. */
export const createLogo = (brand: Element, signal: AbortSignal) => {
  let eyes: ReturnType<typeof createEye>[] = []
  const narrow = matchMedia('(max-width: 559px)')
  const draw = () => {
    brand.innerHTML = nameWithEyes(narrow.matches)
    eyes = narrow.matches ? [] : [...brand.querySelectorAll('.eye')].map(createEye)
    for (const turn of eyes) {
      turn(0, 0, 0)
    }
  }
  document.fonts
    .load(`${String(WEIGHT)} 40px ${FONT}`, NAME)
    .then(
      () => {
        if (!signal.aborted) {
          draw()
          // a phone that is turned
          narrow.addEventListener('change', draw, { signal })
        }
      },
      () => {},
    )
    .catch(reportError)
  return {
    /** The eyes follow the pointer, unless the sloth sleeps. */
    follow: (pointer: Pointer, isAsleep: () => boolean): Part => {
      let [x, y, sleep] = [0, 0, 0]
      return {
        stage: brand,
        live: ({ now, step, rest }, { left, top, width, height }) => {
          const reach = Math.max(170, innerWidth * 0.26)
          const mouse = isAsleep() ? undefined : pointer.at()
          const toX = mouse ? clamp((mouse[0] - left - width / 2) / reach, -1, 1) : 0
          const toY = mouse ? clamp((mouse[1] - top - height / 2) / reach, -1, 1) : 0
          x = approach(x, toX, step, 0.35)
          y = approach(y, toY, step, 0.35)
          sleep = approach(sleep, rest > ASLEEP ? 1 : 0, step, 0.5)
          const blink = Math.max(0, Math.sin((now / 1000) * 0.9) - 0.993) * 140
          for (const turn of eyes) {
            turn(x, y, Math.max(sleep, Math.min(0.8, blink)))
          }
        },
      }
    },
  }
}
