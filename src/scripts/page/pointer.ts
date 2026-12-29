import type { Point } from '../sloth/types.ts'

/** Where the visitor's pointer is on the screen, and since when it rests. */
export const watchPointer = (signal: AbortSignal) => {
  let at: Point | undefined
  let moved = performance.now()
  addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      at = [clientX, clientY]
      moved = performance.now()
    },
    { passive: true, signal },
  )
  return {
    /** Nowhere until it has moved for the first time. */
    at: () => at,
    /** For how many milliseconds nobody has moved it, or since the page has started. */
    rest: (now: number) => now - moved,
  }
}

export type Pointer = ReturnType<typeof watchPointer>
