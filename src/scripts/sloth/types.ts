export type Three = readonly [number, number, number]

/** A place in a painting, in its own pixels, or on a stage. */
export type Point = readonly [x: number, y: number]

/** A soft round shape in a painting: its middle, and how far it reaches to the side and down. */
export type Bell = readonly [x: number, y: number, across: number, down: number]

export type Box = {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** The mouth as it is drawn, in the pixels of a mouth 200 wide. */
export type Mouth = {
  /** Half of its width. */
  readonly width: number
  /** The height of the corners; less than nothing is a smile. */
  readonly corners: number
  /** How deep the two bows hang. */
  readonly depth: number
  /** From 0, closed, to 1. */
  readonly open: number
  /** 1: a round hole, as in a yawn, instead of the two bows. */
  readonly round: number
}

/** How he holds himself at one moment. Everything he does is a change of these numbers. */
export type Pose = {
  /** Where the head turns, from -1 to 1. */
  readonly x: number
  readonly y: number
  /** Where the eyes look, from -1 to 1. */
  readonly eyeX: number
  readonly eyeY: number
  /** How far the head leans, in radians. */
  readonly tilt: number
  readonly breath: number
  /** How far the eyes are open, from 0 to 1. */
  readonly open: number
  /** 1: closed eyes are laughing eyes. */
  readonly happy: number
  /** How far each paw swings. */
  readonly sway: Three
  readonly mouth: Mouth
}

/** The light that falls on him: from where, how strong, and its colour. */
export type Light = {
  readonly from: Point
  readonly power: number
  readonly colour: Three
}

/** The numbers of a CSS filter: brightness, saturate, and hue-rotate in degrees. */
export type Filter = readonly [brightness: number, saturation: number, hue: number]

type Paw = { readonly at: Bell; readonly swings: number }

/** One painting of him, and where on it everything is that moves. */
export type Rig = {
  readonly picture: string
  readonly size: Point
  /** Where his picture lies in `size` when it is only a part of it: x, y, width, height. */
  readonly at?: Bell
  /** How bright the rim of light around him is; where he lies on something, a strong one looks like cut paper. */
  readonly rim?: number
  /** His outline, where a click makes him laugh: "x y,x y". */
  readonly outline: string
  /** How the scene looks by night. The still pictures repeat it as a CSS filter in sloth.css. */
  readonly night: Filter
  readonly head: Bell
  readonly nose: Bell
  readonly back: Bell
  /** Three at most: the drawing program has places for six shapes. */
  readonly paws: readonly [] | readonly [Paw] | readonly [Paw, Paw] | readonly [Paw, Paw, Paw]
  readonly eyes: readonly { readonly at: Point; readonly radius: number; readonly turn?: number }[]
  readonly mouth: { readonly at: Point; readonly scale: number; readonly turn: number }
  /** Where the letters rise while he sleeps. */
  readonly letters?: Point
  /** Where the painting goes on a stage, or on what he lies on. */
  readonly fit: (space: Box) => Box
}

/**
 * What a scene shows: nothing yet, the moving sloth, a sloth whose body rests while his face lives
 * (without a graphics card every drawing of the body would block the page), or the still picture.
 */
export type SceneState = 'waiting' | 'alive' | 'resting' | 'still'
