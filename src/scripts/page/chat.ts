import type { Part } from './loop.ts'

/** The talk beside the phone: every eleven seconds it starts again, one line after the other. */
export const createChat = (talk: Element): Part => {
  const lines = [...talk.children]
  talk.classList.add('play')
  return {
    stage: talk,
    live: ({ now }) => {
      const beat = (now / 1000) % 11
      lines.forEach((line, i) => {
        line.classList.toggle('on', beat > 0.6 + i * 1.7 && beat < 10.2)
      })
    },
  }
}
