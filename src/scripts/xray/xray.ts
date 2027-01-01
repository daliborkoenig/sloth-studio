// X-ray: the page as its own blueprint, in place. Fetched when it is first asked for.
import '../../styles/xray.css'
import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { clamp } from '../numbers.ts'
import { LANDS } from '../page/butterfly.ts'
import { lightOf } from '../sky/looks.ts'
import type { Shown, Sky } from '../sky/sky.ts'
import { STAR_PLACES } from '../sky/star-places.ts'
import { readStars } from '../sky/stars.ts'
import { PACE, TIRED, type Moment } from '../sloth/moods.ts'
import { createRenderer } from '../sloth/renderer.ts'
import type { Scene } from '../sloth/scene.ts'
import type { Box, Light, Point } from '../sloth/types.ts'
import { air, woodIn } from './air.ts'
import { atButterfly, isRoomAround, layNotes, pointers, wordsOn } from './arrows.ts'
import { dome, turnAt } from './dome.ts'
import { cloth, createWave, net, pulls, ray, sight } from './figures.ts'
import { forestLines, slothLines, TREE, woodHere } from './lines.ts'
import { measures } from './measures.ts'
import { fromAbove, moonFace } from './moon.ts'
import { clockTime, minutesOf, WAITING, wordsFor } from './notes.ts'
import { createSheet } from './sheet.ts'

export type Page = {
  readonly hero: HTMLElement
  readonly sloth: Scene
  /** The sloths further down. */
  readonly others: readonly Scene[]
  /** Where the butterfly is; nowhere while she does not fly. */
  readonly fly: () => Point | undefined
  /** What he looks at when the pointer has not moved for so many milliseconds. */
  readonly aim: (rest: number) => Point | undefined
  readonly sky: Sky
  readonly signal: AbortSignal
}

/** The sun turns a degree in so many milliseconds. */
const TURN = 240_000

const DARK: Light = { from: [0, 0], power: 0, colour: [1, 1, 1] }

export const createXray = async ({ hero, sloth, others, fly, aim, sky, signal }: Page) => {
  const stars = readStars(STAR_PLACES)
  const [trip] = others
  const sheet = createSheet(hero, trip?.stage, stars.length, signal)
  const seat = find(hero, '.tree', HTMLElement)
  const wave = createWave()
  // a hand that does not come leaves the notes in the page's own font
  const [forest, tree] = await Promise.all([
    createRenderer(sheet.forest, woodHere(), signal, forestLines()),
    createRenderer(sheet.tree, TREE, signal, forestLines()),
    document.fonts.load('20px Mynerve').catch(() => []),
  ])
  let isOn = false
  let shown: Shown | undefined
  let light = DARK
  let wood: Box = { x: 0, y: 0, width: 1, height: 1 }
  let star: Point | undefined
  let starts: ReturnType<typeof layNotes> = []
  let words: ReturnType<typeof wordsOn> = []
  let hand = 1
  let isAround = false
  let goal: Point | undefined

  /** Draws the forest and the sky anew: at another size, and at every look at the sky. */
  const drawScenery = () => {
    const { clientWidth: width, clientHeight: height } = hero
    if (!shown || !isOn) {
      return
    }
    const { seen } = shown
    const scenery = air(seen, stars, wood, [width, height], isAround)
    sheet.air.innerHTML = scenery.drawing
    star = scenery.star
    sheet.moon.innerHTML = moonFace(seen, 20)
    const { time: moment } = shown
    const midnight = new Date(moment).setHours(0, 0, 0, 0)
    const hours = [0, 6, 12, 18].map((hour) => {
      const then = midnight + hour * 15 * TURN
      return [seen.sunTurn + (then - moment) / TURN, clockTime(then)] as const
    })
    sheet.dome.innerHTML = dome(seen, stars, innerWidth < 821 ? 1.42 : 1, hours)
    sheet.above.innerHTML = fromAbove(seen)
    light = lightOf(seen, shown.dark)
    for (const [name, text] of Object.entries(wordsFor(shown, light))) {
      sheet.write(name, text)
    }
    const time = clockTime(shown.time)
    sheet.clock.textContent = time
    sheet.hour.value = String(minutesOf(shown.time))
    sheet.hour.setAttribute('aria-valuetext', time)
  }

  /** One picture later, and once wherever nothing moves. */
  const draw = ({ step, rest }: Pick<Moment, 'step' | 'rest'>) => {
    const view = sloth.view()
    const pose = sloth.pose()
    sheet.net.setAttribute('d', net(view))
    sheet.pulls.innerHTML = pulls(view)
    sheet.ray.setAttribute('d', ray(view, light))
    const { clientWidth: width, clientHeight: height } = hero
    // further down the page the pointer is not on the first scene, and a tired sloth closes his eyes
    const isSeen =
      goal && rest < TIRED && goal[0] > 0 && goal[0] < width && goal[1] > 0 && goal[1] < height
    sheet.sight.setAttribute('d', isSeen && goal ? sight(view, sloth.rig.eyes, goal) : '')
    if (trip) {
      sheet.pullsBelow.innerHTML = pulls(trip.view())
    }
    sheet.cloth.setAttribute('d', cloth(pose))
    const breath = wave(pose.breath, step, sloth.isAsleep() ? PACE.breathAsleep : PACE.breath)
    sheet.wave.setAttribute('d', breath.path)
    sheet.bob.setAttribute('cy', String(breath.y))
    sheet.waited.style.width = markup`${(clamp(rest, 0, WAITING) / WAITING) * 100}%`
    const her = rest < LANDS ? fly() : undefined
    sheet.signs.innerHTML =
      pointers({ starts, view, width, isAround, star }) +
      (her ? atButterfly(her, words, [width, 19 * hand]) : '')
  }
  let last = { step: 0, rest: 0 }

  /** Puts everything in its place, when the page has another size. */
  const lay = () => {
    if (!isOn) {
      return
    }
    const { clientWidth: width, clientHeight: height } = hero
    const view = sloth.view()
    wood = woodIn(innerWidth, innerHeight)
    isAround = isRoomAround(view, width)
    hand = clamp(height / 900, 0.8, 1.25)
    for (const svg of [sheet.air, sheet.wires, sheet.ink]) {
      svg.setAttribute('viewBox', markup`0 0 ${width} ${height}`)
    }
    sheet.ink.style.fontSize = markup`${19 * hand}px`
    starts = layNotes(sheet.notes, hero, view, hand)
    sheet.measures.innerHTML = measures(hero, hand)
    words = wordsOn(hero, sheet.notes)
    const dots = Math.min(2, devicePixelRatio || 1)
    const [across, down] = [Math.round(width * dots), Math.round(height * dots)]
    for (const canvas of [sheet.forest, sheet.tree]) {
      if (canvas.width !== across || canvas.height !== down) {
        canvas.width = across
        canvas.height = down
      }
    }
    const whole = { x: 0, y: 0, width, height }
    const { offsetLeft: x, offsetTop: y, offsetWidth, offsetHeight } = seat
    const where = { x, y, width: offsetWidth, height: offsetHeight }
    for (const [drawing, box] of [
      [forest, wood],
      [tree, where],
    ] as const) {
      drawing?.draw({ box, scale: 1, moves: [] }, whole, DARK, [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
    }
    drawScenery()
    draw(last)
  }

  sky.watch((now) => {
    shown = now
    drawScenery()
    if (isOn) {
      draw(last)
    }
  })
  const sized = new ResizeObserver(lay)
  sized.observe(hero)
  // the switch changes the paper after the sky has been looked at
  const repainted = new MutationObserver(lay)
  repainted.observe(document.documentElement, { attributeFilter: ['data-sky'] })
  signal.addEventListener('abort', () => {
    sized.disconnect()
    repainted.disconnect()
  })

  sheet.hour.addEventListener('input', () => {
    sky.show(Number(sheet.hour.value))
  })
  // the sun can be pulled along its way; the slider stays for the keyboard
  let isPulled = false
  sheet.dome.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Element && event.target.closest('.grab')) {
      isPulled = true
      sheet.dome.setPointerCapture(event.pointerId)
      event.preventDefault()
    }
  })
  sheet.dome.addEventListener('pointermove', ({ clientX, clientY }) => {
    const matrix = sheet.dome.getScreenCTM()
    if (isPulled && shown && matrix) {
      const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse())
      const turned = turnAt(shown.seen, [x, y]) - shown.seen.sunTurn
      sky.show(minutesOf(shown.time + turned * TURN))
    }
  })
  for (const end of ['pointerup', 'pointercancel']) {
    sheet.dome.addEventListener(end, () => {
      isPulled = false
    })
  }

  return {
    /** Gets the sloths ready, in lines or painted, before the page turns. */
    prepare: async (inLines: boolean) => {
      if (!inLines) {
        sky.show(undefined)
      }
      await Promise.all(
        [sloth, ...others].map((scene) => scene.draws(inLines ? slothLines() : undefined)),
      )
    },
    /** The page has turned: everything is put in its place. */
    turned: (inLines: boolean) => {
      isOn = inLines
      lay()
      if (inLines) {
        // the paper has its colour only now
        for (const scene of [sloth, ...others]) {
          scene.redraw()
        }
      }
    },
    live: (moment: Moment) => {
      last = { step: 0, rest: moment.rest }
      if (isOn) {
        goal = aim(moment.rest)
        draw(moment)
      }
    },
  }
}

export type Xray = Awaited<ReturnType<typeof createXray>>
