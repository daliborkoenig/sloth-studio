// Draws the paintings as white lines: the graphics card looks for edges in them, dot by dot.
import dayPainting from '../../assets/toon/day.webp'
import type { Ink } from '../sloth/renderer.ts'
import type { Rig, Three } from '../sloth/types.ts'

type Look = {
  /** How far apart the dots are that are compared, in dots of the page. */
  readonly reach: string
  /** 1: what is painted covers what is behind it. */
  readonly solid: string
  /** How strong an edge must be to be seen at all, and to be seen in full. */
  readonly from: string
  readonly to: string
  readonly strength: string
}

/** The numbers are text with a point in them, as the program needs them. */
const edges = ({ reach, solid, from, to, strength }: Look) => `precision highp float;
uniform sampler2D painting;
uniform vec4 box;
uniform vec2 size;
uniform vec3 sun, ground;
varying vec2 place;
varying float facing;
float at(float x, float y) {
  vec4 c = texture2D(painting, (place + vec2(x, y) * ${reach} * size.x / box.z) / size);
  return dot(c.rgb, vec3(.35, .5, .15)) + c.a * .7;
}
void main() {
  vec2 t = place / size;
  if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) { gl_FragColor = vec4(0); return; }
  float a = at(-1., -1.), b = at(0., -1.), c = at(1., -1.), d = at(-1., 0.);
  float e = at(1., 0.), f = at(-1., 1.), g = at(0., 1.), h = at(1., 1.);
  vec2 slope = vec2(c + 2. * e + h - a - 2. * d - f, f + 2. * g + h - a - 2. * b - c);
  float edge = smoothstep(${from}, ${to}, length(slope)) * ${strength};
  float body = texture2D(painting, t).a * ${solid};
  float lit = body * sun.z * max(facing, 0.) * .5;
  vec3 ink = vec3(.922, .957, .969);
  gl_FragColor = vec4(mix(ground, ink, min(1., lit)) * body * (1. - edge) + ink * edge, body + edge * (1. - body));
}`

const HIM = edges({ reach: '.95', solid: '1.', from: '.3', to: '.75', strength: '1.' })
const FOREST = edges({ reach: '1.', solid: '0.', from: '.26', to: '.9', strength: '.3' })

/** The forest of the first scene, which has no sloth and does not bend. */
export const WOOD = { picture: dayPainting, size: [2040, 1152] } as const satisfies Pick<
  Rig,
  'picture' | 'size'
>

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    throw new Error('This browser cannot change a painting')
  }
  return { canvas, context }
}

/** The colour most of the branch has, left of him. */
const barkOf = (context: CanvasRenderingContext2D, scale: number) => {
  const { data } = context.getImageData(100 * scale, 330 * scale, 1200 * scale, 200 * scale)
  const sum = [0, 0, 0]
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) > 250) {
      count += 1
      sum.forEach((value, k) => {
        sum[k] = value + (data[i + k] ?? 0)
      })
    }
  }
  return `rgb(${sum.map((value) => String(Math.round(value / Math.max(1, count)))).join(' ')})`
}

/** Gives everything that is not him one even colour: then the branch has an outline and no bark. */
const plainBranch = (rig: Rig) => async (painting: ImageBitmap) => {
  const { width, height } = painting
  // the file is smaller than the numbers of the rig
  const scale = width / rig.size[0]
  const him = new Path2D(
    `M${rig.outline
      .split(',')
      .map((pair) =>
        pair
          .split(' ')
          .map((value) => String(Number(value) * scale))
          .join(' '),
      )
      .join('L')}Z`,
  )
  const all = canvasOf(width, height)
  all.context.drawImage(painting, 0, 0)
  const cover = canvasOf(width, height)
  cover.context.fillStyle = barkOf(all.context, scale)
  cover.context.fillRect(0, 0, width, height)
  cover.context.globalCompositeOperation = 'destination-out'
  cover.context.lineJoin = 'round'
  cover.context.fill(him)
  // a soft edge, or the change of colour would be a line of its own; `filter` is missing in Safari
  for (const wide of [26, 20, 14, 8]) {
    cover.context.globalAlpha = 0.45
    cover.context.lineWidth = wide * scale
    cover.context.stroke(him)
  }
  all.context.globalCompositeOperation = 'source-atop'
  all.context.drawImage(cover.canvas, 0, 0)
  return createImageBitmap(all.canvas, { premultiplyAlpha: 'premultiply' })
}

/** The colour of the paper, as the page shows it now. */
const paper = (): Three => {
  const [red = 0, green = 0, blue = 0] = (
    getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? []
  ).map((value) => Number(value) / 255)
  return [red, green, blue]
}

/** Him in lines, on the paper. */
export const linesOf = (rig: Rig): Ink => ({
  program: HIM,
  ground: paper,
  // only the first scene has a branch
  ...(rig.paws.length > 0 && rig.letters ? { before: plainBranch(rig) } : {}),
})

export const forestLines = (): Ink => ({ program: FOREST, ground: paper })
