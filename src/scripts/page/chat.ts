import type { Part } from './loop.ts'

/** The talk beside the phone: every eleven seconds it starts again, one line after the other. */
export const createChat = (talk: Element, signal: AbortSignal): Part => {
  const lines = [...talk.children]
  // it hides the lines, so it goes with what shows them again
  talk.classList.add('play')
  signal.addEventListener('abort', () => {
    talk.classList.remove('play')
  })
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
