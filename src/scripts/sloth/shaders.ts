/** How many soft shapes the drawing program adds up: head, nose, back and three paws. */
export const BELLS = 6

const [COLUMNS, ROWS] = [80, 48]

/**
 * The bend is smooth, so it is worked out only at the corners of a grid over the stage; the graphics card
 * fills in between. Two triangles for each cell; the corners must stay under 65,536 for the 16-bit index.
 */
export const grid = () => {
  const corners: number[] = []
  const triangles: number[] = []
  for (let y = 0; y <= ROWS; y++) {
    for (let x = 0; x <= COLUMNS; x++) {
      corners.push((x / COLUMNS) * 2 - 1, (y / ROWS) * 2 - 1)
      if (x < COLUMNS && y < ROWS) {
        const i = y * (COLUMNS + 1) + x
        const below = i + COLUMNS + 1
        triangles.push(i, i + 1, below, below, i + 1, below + 1)
      }
    }
  }
  return { corners: new Float32Array(corners), triangles: new Uint16Array(triangles) }
}

/**
 * Bends the painting. The painting has no depth: how round he is, for the light, is taken from the soft
 * shapes of the head (0) and the back (2).
 */
export const BEND = `precision highp float;
attribute vec2 corner;
uniform vec4 box;
uniform vec2 stage, size;
uniform vec3 sun;
uniform vec4 bells[${String(BELLS)}];
uniform vec3 moves[${String(BELLS)}];
varying vec2 place;
varying float facing;
void main() {
  vec2 p = (vec2(corner.x + 1., 1. - corner.y) / 2. * stage - box.xy) / box.zw * size;
  place = p;
  for (int i = 0; i < ${String(BELLS)}; i++) {
    vec2 r = p - bells[i].xy, d = r / bells[i].zw;
    place -= exp(-dot(d, d) * .5) * (moves[i].xy + moves[i].z * vec2(-r.y, r.x));
  }
  vec2 n = vec2(0);
  for (int i = 0; i < 3; i += 2) {
    vec2 d = (place - bells[i].xy) / (bells[i].zw * 2.3);
    n += d * exp(-dot(d, d) * .5);
  }
  facing = dot(n, sun.xy);
  gl_Position = vec4(corner, 0, 1);
}`

/**
 * Colours him. The side that faces the light gets brighter, the far side darker, and every edge that faces it a
 * bright rim; that has a hard edge, so it is worked out for every dot. The night colours come after the light.
 * `at` is where the picture lies in the numbers of the rig. No colour may be brighter than its own alpha, or his lit edges come out too bright; the night only darkens.
 */
export const COLOUR = `precision highp float;
uniform sampler2D painting;
uniform vec4 at;
uniform vec3 sun, tone;
uniform mat3 night;
uniform float rim;
varying vec2 place;
varying float facing;
void main() {
  vec2 t = (place - at.xy) / at.zw;
  if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) { gl_FragColor = vec4(0); return; }
  vec4 c = texture2D(painting, t);
  if (sun.z > 0. && c.a > 0.) {
    float edge = max(0., c.a - texture2D(painting, t + sun.xy * 7. / at.zw).a);
    c.rgb = min(c.rgb * (1. + sun.z * facing * .85) + tone * c.a * sun.z * (max(facing, 0.) * .24 + edge * rim), c.a);
  }
  gl_FragColor = vec4(c.rgb * night, c.a);
}`
