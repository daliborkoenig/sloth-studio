import { markup } from '../markup.ts'
import type { Scene } from '../sloth/scene.ts'
import type { Part } from './loop.ts'

/** Sixteen fireflies, always the same ones: half of them around him, half down in the forest. The style sheet moves them. */
export const fireflies = () =>
  Array.from({ length: 16 }, (_, i) => {
    const odd = i % 2 === 1
    const left = odd ? 46 + ((i * 23) % 50) : (i * 31 + 3) % 94
    const top = odd ? 9 + ((i * 13) % 56) : 62 + ((i * 7) % 32)
    const [x, y] = [(odd ? 1 : -1) * (18 + i * 3), -14 - ((i * 7) % 40)]
    return markup`<i style="left:${left}%;top:${top}%;--t:${5 + (i % 5)}s;--d:-${(i * 1.7) % 9}s;--x:${x}px;--y:${y}px"></i>`
  }).join('')

/** The forest behind him moves a little against his head, until the computer turns out to be slow. */
export const createForest = (hero: Element, sloth: Scene) => {
  const layers = [...hero.querySelectorAll('.wood, .sky')].filter((e) => e instanceof HTMLElement)
  let moves = true
  const part: Part = {
    stage: hero,
    live: () => {
      if (moves) {
        const { x, y } = sloth.pose()
        for (const { style } of layers) {
          style.transform = markup`translate(${-x * 14}px,${-y * 8}px)`
        }
      }
    },
  }
  return {
    part,
    rest: () => {
      moves = false
    },
  }
}
