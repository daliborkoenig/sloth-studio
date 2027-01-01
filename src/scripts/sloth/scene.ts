import { markup } from '../markup.ts'
import type { Quality } from '../page/quality.ts'
import { movesOf, partOf, pictureOf, placeOf, type View } from './bend.ts'
import { DAY, filtered } from './colours.ts'
import { createFace } from './face.ts'
import { createMood, type Character, type Moment } from './moods.ts'
import { REST } from './poses.ts'
import { createRenderer, type Ink, type Renderer } from './renderer.ts'
import type { Box, Light, Point, Pose, Rig, SceneState } from './types.ts'

const NO_LIGHT: Light = { from: [0, 0], power: 0, colour: [1, 1, 1] }

type Options = Character & {
  /** What stands over him on the stage: he makes room when it grows. */
  readonly above?: readonly HTMLElement[]
  /** What he lies on. The style sheet says where that is, and he goes with it. */
  readonly seat?: HTMLElement
  /** A picture that lies flat on the painting. */
  readonly screen?: SVGGElement | undefined
  /** Hears of every change of what the scene shows. */
  readonly became?: (state: SceneState) => void
}

/**
 * One sloth: a painting that is bent softly (head, breath, paws), with a live face drawn on top.
 * `signal` ends him and takes everything off the stage again.
 */
export const startScene = (
  stage: HTMLElement,
  rig: Rig,
  signal: AbortSignal,
  { above = [], seat, screen, became, ...character }: Options,
) => {
  const canvas = document.createElement('canvas')
  const face = createFace(rig, screen)
  const mood = createMood({ ...character, born: performance.now() })
  let state: SceneState = 'waiting'
  let pose = REST
  let light = NO_LIGHT
  let dark = false
  let colours = DAY
  let quality: Quality = 1
  let renderer: Renderer | undefined
  /** The ink he is to be drawn with instead of his painting, and what draws it, on a canvas of its own. */
  let ink: Ink | undefined
  let inked: { readonly canvas: HTMLCanvasElement; readonly renderer: Renderer } | undefined
  let box: Box = { x: 0, y: 0, width: 1, height: 1 }
  let part = box

  /** The only place that says on the page what the scene shows. */
  const become = (next: SceneState) => {
    state = next
    stage.classList.toggle('ready', next === 'alive' || next === 'resting')
    stage.classList.toggle('flat', next === 'still')
    became?.(next)
  }
  const view = (): View => ({
    box,
    scale: box.width / rig.size[0],
    moves: movesOf(rig, state === 'resting' ? REST : pose),
  })
  const draw = () => {
    const now = view()
    face.draw(pose, now)
    const drawn = ink ? inked?.renderer : renderer
    drawn?.draw(now, part, light, colours)
  }
  /** Puts the drawing where it belongs, and never draws it finer than the painting itself. */
  const place = () => {
    const { clientWidth: width, clientHeight: height } = stage
    // where the words over him end
    const end = Math.max(0, ...above.map((e) => e.offsetTop + e.offsetHeight))
    stage.style.setProperty('--above', markup`${end}px`)
    const { left, top } = stage.getBoundingClientRect()
    const where = seat?.getBoundingClientRect()
    box = rig.fit(
      where
        ? { x: where.x - left, y: where.y - top, width: where.width, height: where.height }
        : { x: 0, y: 0, width, height },
    )
    part = partOf(pictureOf(rig, box), width, height)
    const canvases = inked ? [canvas, inked.canvas] : [canvas]
    for (const { style } of [...canvases, face.svg]) {
      style.left = markup`${part.x}px`
      style.top = markup`${part.y}px`
      style.width = markup`${part.width}px`
      style.height = markup`${part.height}px`
    }
    face.cover(part)
    const finest = Math.max(1, (1.3 * rig.size[0]) / box.width)
    // a resting body is drawn so rarely that it can stay sharp
    const dots = Math.min(2, devicePixelRatio || 1, finest) * (state === 'resting' ? 1 : quality)
    const [across, down] = [Math.round(part.width * dots), Math.round(part.height * dots)]
    for (const sheet of canvases) {
      // a canvas that is given a size, even its own, starts anew
      if (sheet.width !== across || sheet.height !== down) {
        sheet.width = across
        sheet.height = down
      }
    }
  }
  const standStill = () => {
    if (!signal.aborted) {
      renderer = undefined
      still(stage)
      become('still')
    }
  }
  /** Shows the painting or the lines, whichever is asked for now. False: this browser cannot draw the lines. */
  const lay = async () => {
    if (ink && !inked) {
      const sheet = document.createElement('canvas')
      const made = await createRenderer(sheet, rig, signal, ink)
      if (!made || signal.aborted) {
        return false
      }
      sheet.className = 'inked'
      inked = { canvas: sheet, renderer: made }
      canvas.after(sheet)
    }
    place()
    draw()
    return true
  }
  const comeAlive = async () => {
    const made = await createRenderer(canvas, rig, signal)
    if (!made) {
      standStill()
    } else if (!signal.aborted) {
      renderer = made
      become(made.slow ? 'resting' : 'alive')
      await lay()
    }
  }

  signal.addEventListener('abort', () => {
    canvas.remove()
    inked?.canvas.remove()
    face.svg.remove()
    become('waiting')
  })
  stage.append(canvas, face.svg)
  place()
  // the graphics card has let go of the drawing: his face alone would be left
  canvas.addEventListener('webglcontextlost', standStill, { signal })
  face.outline.addEventListener(
    'click',
    () => {
      mood.laugh(performance.now())
    },
    { signal },
  )
  // his painting is fetched only once he comes near; whatever goes wrong, the still picture stands in for him
  const comes = new IntersectionObserver(
    (crossings) => {
      if (crossings.some(({ isIntersecting }) => isIntersecting)) {
        comes.disconnect()
        comeAlive().catch(standStill)
      }
    },
    { rootMargin: '100px' },
  )
  const sized = new ResizeObserver(() => {
    place()
    draw()
  })
  signal.addEventListener('abort', () => {
    comes.disconnect()
    sized.disconnect()
  })
  comes.observe(stage)
  for (const element of [stage, ...above]) {
    sized.observe(element, { box: 'border-box' })
  }

  let asleep = false
  return {
    stage,
    rig,
    /** One picture later. */
    live: (moment: Moment) => {
      ;({ pose, asleep } = mood.live(pose, moment))
      face.dream(asleep)
      if (state === 'resting') {
        face.draw(pose, view())
      } else if (state === 'alive') {
        draw()
      }
    },
    /** Out of sight nobody sees him dream. */
    away: () => {
      asleep = false
      face.dream(false)
    },
    hold: (held: Pose) => {
      pose = held
      draw()
    },
    /** The colours of day or night, and the light that falls on him. */
    shine: (night: boolean, falls = NO_LIGHT) => {
      const turned = night !== dark
      if (turned) {
        dark = night
        colours = night ? filtered(rig.night) : DAY
        face.paint(colours)
      }
      if (turned || JSON.stringify(falls) !== JSON.stringify(light)) {
        light = falls
        draw()
      }
    },
    coarsen: (next: Quality) => {
      quality = next
      if (state !== 'resting') {
        place()
        draw()
      }
    },
    /**
     * Draws him with an ink instead of his painting; `undefined`: the painting again. A scene that still waits
     * remembers it and fetches nothing. False: this browser cannot.
     */
    draws: async (next: Ink | undefined) => {
      ink = next
      return state === 'waiting' || lay()
    },
    /** Draws him once more as he is: the paper under his lines has another colour. */
    redraw: draw,
    /** Where his painting is, and how it is bent now. */
    view,
    pose: () => pose,
    isAsleep: () => asleep,
    /** Where a place of the painting is on the stage now, and how large the painting is there. */
    point: (at: Point) => {
      const now = view()
      return { ...placeOf(now, at), scale: now.scale }
    },
  }
}

export type Scene = ReturnType<typeof startScene>
