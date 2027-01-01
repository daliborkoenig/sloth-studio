import { clamp } from '../numbers.ts'
import type { Bell, Box, Point, Pose, Rig, Three } from './types.ts'

/** One soft shape and its movement: to the side, down, and a turn in radians. */
type Move = { readonly bell: Bell; readonly by: Three }

/** Where the painting is on the stage, and how it is bent. The face and the picture both read this one. */
export type View = {
  readonly box: Box
  readonly scale: number
  readonly moves: readonly Move[]
}

/** The movement of a pose. The first is the head and the third the back: the light needs their places. */
export const movesOf = (rig: Rig, pose: Pose): readonly Move[] => [
  { bell: rig.head, by: [pose.x * 15, pose.y * 9 + pose.breath * 2.5, pose.tilt] },
  { bell: rig.nose, by: [pose.x * 10, pose.y * 6, 0] },
  { bell: rig.back, by: [0, -pose.breath * 4.5, 0] },
  ...rig.paws.map(({ at, swings }, i): Move => ({
    bell: at,
    by: [(pose.sway[i] ?? 0) * swings, 0, 0],
  })),
]

/** Where a place of the painting is on the stage once he is bent, and how far it is turned, in degrees. */
export const placeOf = ({ box, scale, moves }: View, [x, y]: Point) => {
  let [toX, toY, turn] = [x, y, 0]
  for (const { bell, by } of moves) {
    const [right, below] = [x - bell[0], y - bell[1]]
    const share = Math.exp(-((right / bell[2]) ** 2 + (below / bell[3]) ** 2) / 2)
    toX += share * (by[0] - by[2] * below)
    toY += share * (by[1] + by[2] * right)
    turn += share * by[2]
  }
  return { x: box.x + toX * scale, y: box.y + toY * scale, turn: (turn * 180) / Math.PI }
}

/** Where his picture is on the stage, with room for the letters that rise while he sleeps. */
export const pictureOf = ({ at, size }: Rig, box: Box): Box => {
  if (!at) {
    return box
  }
  const scale = box.width / size[0]
  const room = 130
  return {
    x: box.x + (at[0] - room) * scale,
    y: box.y + (at[1] - room) * scale,
    width: (at[2] + 2 * room) * scale,
    height: (at[3] + 2 * room) * scale,
  }
}

/** The part of a stage that has something of the painting in it, with a little room for the bend. Only that is drawn. */
export const partOf = (box: Box, width: number, height: number): Box => {
  const [x, y] = [clamp(Math.floor(box.x - 8), 0, width), clamp(Math.floor(box.y - 8), 0, height)]
  const right = clamp(Math.ceil(box.x + box.width + 8), 0, width)
  const bottom = clamp(Math.ceil(box.y + box.height + 8), 0, height)
  return { x, y, width: Math.max(1, right - x), height: Math.max(1, bottom - y) }
}
