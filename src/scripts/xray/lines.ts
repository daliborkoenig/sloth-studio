// Draws the paintings as white lines: the graphics card looks for edges in them, dot by dot.
import tree from '../../assets/scenes/tree.webp'
import { paintingsHere } from '../scenes.ts'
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
uniform vec4 box, at;
uniform vec2 size;
uniform vec3 sun, ground;
varying vec2 place;
varying float facing;
float shade(float x, float y) {
  vec4 c = texture2D(painting, (place - at.xy + vec2(x, y) * ${reach} * size.x / box.z) / at.zw);
  return dot(c.rgb, vec3(.35, .5, .15)) + c.a * .7;
}
void main() {
  vec2 t = (place - at.xy) / at.zw;
  if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) { gl_FragColor = vec4(0); return; }
  float a = shade(-1., -1.), b = shade(0., -1.), c = shade(1., -1.), d = shade(-1., 0.);
  float e = shade(1., 0.), f = shade(-1., 1.), g = shade(0., 1.), h = shade(1., 1.);
  vec2 slope = vec2(c + 2. * e + h - a - 2. * d - f, f + 2. * g + h - a - 2. * b - c);
  float edge = smoothstep(${from}, ${to}, length(slope)) * ${strength};
  float body = texture2D(painting, t).a * ${solid};
  float lit = body * sun.z * max(facing, 0.) * .5;
  vec3 ink = vec3(.922, .957, .969);
  gl_FragColor = vec4(mix(ground, ink, min(1., lit)) * body * (1. - edge) + ink * edge, body + edge * (1. - body));
}`

const HIM = edges({ reach: '.95', solid: '1.', from: '.3', to: '.75', strength: '1.' })
const FOREST = edges({ reach: '1.', solid: '0.', from: '.26', to: '.9', strength: '.3' })

/** The great tree he lies on, whose picture is only as wide as the tree is. It does not bend. */
export const TREE: Pick<Rig, 'picture' | 'size' | 'at'> = {
  picture: tree,
  size: [2040, 1786],
  at: [877, 0, 1163, 1786],
}

/** The forest of the first scene, which has no sloth and does not bend. */
export const woodHere = (): Pick<Rig, 'picture' | 'size'> => ({
  picture: paintingsHere().day,
  size: [2040, 1152],
})

/** The colour of the paper, as the page shows it now. */
const paper = (): Three => {
  const [red = 0, green = 0, blue = 0] = (
    getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? []
  ).map((value) => Number(value) / 255)
  return [red, green, blue]
}

/** Him in lines, on the paper. */
export const slothLines = (): Ink => ({ program: HIM, ground: paper })

export const forestLines = (): Ink => ({ program: FOREST, ground: paper })
