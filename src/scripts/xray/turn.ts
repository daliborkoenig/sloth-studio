// Turns X-ray on and off. The only part of it that every visit loads.
import type { Moment } from '../sloth/moods.ts'
import type { SceneState } from '../sloth/types.ts'
import type { Page, Xray } from './xray.ts'

/** X-ray explains only where its notes stand beside what they tell of: on a smaller window there is none. */
const ROOM = '(min-width: 1200px)'

/** A wipe from top to bottom where the browser can do it. */
const change = async (isStill: boolean, apply: () => void) => {
  if (isStill || !('startViewTransition' in document)) {
    apply()
    return
  }
  const wipe = document.startViewTransition(apply)
  // a second press skips the wipe of the first, which is no fault: the change itself is made all the same
  wipe.ready.catch(() => undefined)
  await wipe.updateCallbackDone
}

/**
 * The state stands on `<html>` as `data-xray`, "on" or "off", where the button and the styles read it. Without it, there
 * are no lines to show or no room for them, and no button. `page` is asked for when X-ray is first turned on.
 */
export const createTurn = (page: () => Page, signal: AbortSignal, isCalm: boolean) => {
  const root = document.documentElement
  let xray: Promise<Xray> | undefined
  let drawn: Xray | undefined
  let wanted = false
  let isDrawn = false
  const room = matchMedia(ROOM)

  const load = async () => {
    const { createXray } = await import('./xray.ts')
    return createXray(page())
  }
  const turn = async (next: boolean) => {
    wanted = next
    try {
      xray ??= load()
      drawn = await xray
    } catch (error) {
      // the page stays painted, and the next press asks again
      xray = undefined
      wanted = false
      reportError(error)
      return
    }
    const now = drawn
    const isOn = root.dataset.xray === 'on'
    // the last press counts, whatever was pressed while it was on its way
    if (signal.aborted || root.dataset.xray === undefined || wanted === isOn) {
      return
    }
    await now.prepare(wanted)
    const isStill = isCalm || root.classList.contains('paused')
    await change(isStill, () => {
      root.dataset.xray = wanted ? 'on' : 'off'
      now.turned(wanted)
      if (wanted) {
        // the button stands at the end of the page, and what there is to see at its top
        scrollTo({ top: 0, behavior: 'instant' })
      }
    })
    // the window may have become too small on the way
    offer()
  }
  const offer = () => {
    if (isDrawn && room.matches) {
      root.dataset.xray ??= 'off'
    } else if (isDrawn && root.dataset.xray === 'on') {
      turn(false).catch(reportError)
    } else {
      delete root.dataset.xray
    }
  }
  room.addEventListener('change', offer, { signal })
  addEventListener(
    'keydown',
    ({ key }) => {
      if (key === 'Escape' && root.dataset.xray === 'on') {
        turn(false).catch(reportError)
      }
    },
    { signal },
  )
  signal.addEventListener('abort', () => {
    delete root.dataset.xray
  })
  return {
    toggle: () => {
      turn(root.dataset.xray !== 'on').catch(reportError)
    },
    /** What the first scene shows: without a drawing of him there is nothing to turn into lines. */
    became: (state: SceneState) => {
      if (state === 'alive' || state === 'resting') {
        isDrawn = true
        offer()
      } else if (state === 'still') {
        isDrawn = false
        offer()
      }
    },
    live: (moment: Moment) => {
      drawn?.live(moment)
    },
  }
}
