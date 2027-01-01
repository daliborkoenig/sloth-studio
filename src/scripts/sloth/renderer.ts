import type { View } from './bend.ts'
import type { Matrix } from './colours.ts'
import { BELLS, BEND, COLOUR, grid } from './shaders.ts'
import type { Box, Light, Rig, Three } from './types.ts'

/** Another way to colour the dots than the painting's own. The program can read `size`, `at` and `box` too. */
export type Ink = {
  readonly program: string
  /** The colour of the paper; asked at every drawing, because the switch changes it. */
  readonly ground: () => Three
}

/** What the browser calls a graphics card that is only the processor. */
const NO_CARD = /swiftshader|llvmpipe|basic render/i

const HOW: WebGLContextAttributes = { antialias: false }

/** The painting, unpacked beside the page's own work. */
const fetchPainting = async (address: string, signal: AbortSignal) => {
  const answer = await fetch(address, { signal })
  if (!answer.ok) {
    throw new Error(`${address} answers ${String(answer.status)}`)
  }
  return createImageBitmap(await answer.blob(), { premultiplyAlpha: 'premultiply' })
}

/** Without a graphics card the browser fakes one on the processor, and every drawing blocks the page. */
const connect = (canvas: HTMLCanvasElement) => {
  const quick = canvas.getContext('webgl', { ...HOW, failIfMajorPerformanceCaveat: true })
  const gl = quick ?? canvas.getContext('webgl', HOW)
  if (!gl) {
    return undefined
  }
  const card = gl.getExtension('WEBGL_debug_renderer_info')
  const name: unknown = gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  return { gl, slow: !quick || NO_CARD.test(String(name)) }
}

/** Translates the drawing program beside the page's own work where the browser can. */
const compile = async (gl: WebGLRenderingContext, colour: string) => {
  const program = gl.createProgram()
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, BEND],
    [gl.FRAGMENT_SHADER, colour],
  ] as const) {
    const shader = gl.createShader(kind)
    if (!shader) {
      return undefined
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  const beside = gl.getExtension('KHR_parallel_shader_compile')
  while (
    beside &&
    !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR) &&
    !gl.isContextLost()
  ) {
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : undefined
}

const load = (gl: WebGLRenderingContext, program: WebGLProgram, painting: ImageBitmap) => {
  const { corners, triangles } = grid()
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painting)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  return triangles.length
}

/** What the drawing program has to know of a painting. */
type Shape = Pick<Rig, 'size' | 'at' | 'rim'>

export type Renderer = {
  /** Every drawing blocks the page here: draw him only when something other than his pose changes. */
  readonly slow: boolean
  /** `part`: the part of the stage the canvas covers. */
  readonly draw: (view: View, part: Box, light: Light, colours: Matrix) => void
}

const prepare = async (
  canvas: HTMLCanvasElement,
  painting: ImageBitmap,
  { size, at: where = [0, 0, ...size], rim = 0.8 }: Shape,
  signal: AbortSignal,
  ink: Ink | undefined,
): Promise<Renderer | undefined> => {
  const connected = signal.aborted ? undefined : connect(canvas)
  if (!connected) {
    return undefined
  }
  const { gl, slow } = connected
  signal.addEventListener('abort', () => gl.getExtension('WEBGL_lose_context')?.loseContext())
  const program = await compile(gl, ink?.program ?? COLOUR)
  if (!program || signal.aborted) {
    return undefined
  }
  const count = load(gl, program, painting)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const uniform = {
    box: at('box'),
    stage: at('stage'),
    size: at('size'),
    at: at('at'),
    sun: at('sun'),
    rim: at('rim'),
    tone: at('tone'),
    night: at('night'),
    ground: at('ground'),
    bells: at('bells'),
    moves: at('moves'),
  }
  return {
    slow,
    draw: ({ box, moves }, part, { from, power, colour }, colours) => {
      gl.uniform4f(uniform.box, box.x - part.x, box.y - part.y, box.width, box.height)
      gl.uniform2f(uniform.stage, part.width, part.height)
      gl.uniform2f(uniform.size, ...size)
      gl.uniform3f(uniform.tone, ...colour)
      gl.uniformMatrix3fv(uniform.night, false, colours.flat())
      if (ink) {
        gl.uniform3f(uniform.ground, ...ink.ground())
      }
      gl.uniform3f(uniform.sun, ...from, power)
      gl.uniform1f(uniform.rim, rim)
      gl.uniform4f(uniform.at, ...where)
      // a shape that is not there has a reach too, or the card divides by nothing
      const bells = new Float32Array(BELLS * 4).fill(1)
      const by = new Float32Array(BELLS * 3)
      moves.forEach((move, i) => {
        bells.set(move.bell, i * 4)
        by.set(move.by, i * 3)
      })
      gl.uniform4fv(uniform.bells, bells)
      gl.uniform3fv(uniform.moves, by)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    },
  }
}

/**
 * Draws one painting on a canvas with WebGL. `undefined`: this browser or its graphics card cannot, or it is too late.
 * It rejects when the painting does not come, also because `signal` has ended the wait for it.
 */
export const createRenderer = async (
  canvas: HTMLCanvasElement,
  { picture, ...shape }: Shape & Pick<Rig, 'picture'>,
  signal: AbortSignal,
  ink?: Ink,
) => {
  const painting = await fetchPainting(picture, signal)
  try {
    return await prepare(canvas, painting, shape, signal, ink)
  } finally {
    // the graphics card has a copy; unpacked, the painting takes megabytes
    painting.close()
  }
}
