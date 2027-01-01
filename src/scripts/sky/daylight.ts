import type { Clock } from './clock.ts'

const root = () => document.documentElement

/** Storage can be switched off: then a choice holds until the page is left. */
const withStorage = <Answer>(ask: (storage: Storage) => Answer) => {
  try {
    return ask(localStorage)
  } catch {
    return undefined
  }
}

const stored = () =>
  withStorage((storage) => ({
    isNight: storage.getItem('sky') === 'night',
    until: Number(storage.getItem('sky-until')),
  }))

/**
 * Day or night is what it is outside, until the switch says otherwise. That choice holds until it next gets light or
 * dark there, or until the switch is moved back; the browser keeps it that long (the head of the page reads it). The page's
 * state is on `<html>`, as `data-sky`. `asked`: what the address wants, for this one visit.
 */
export const createDaylight = (asked: string | null, clock: Clock, onChange: () => void) => {
  let choice =
    asked === null ? stored() : { isNight: asked === 'night', until: Number.POSITIVE_INFINITY }
  const forget = () => {
    choice = undefined
    withStorage((storage) => {
      storage.removeItem('sky')
      storage.removeItem('sky-until')
    })
  }
  const isNight = () => {
    if (choice && choice.until <= Date.now()) {
      forget()
    }
    return choice?.isNight ?? clock.isDark()
  }
  return {
    isNight,
    set: (sky: 'day' | 'night') => {
      if (root().dataset.sky !== sky) {
        root().dataset.sky = sky
      }
    },
    toggle: () => {
      const next = !isNight()
      if (next === clock.isDark()) {
        forget()
      } else {
        const until = Date.now() + clock.untilItTurns()
        choice = { isNight: next, until }
        withStorage((storage) => {
          storage.setItem('sky', next ? 'night' : 'day')
          storage.setItem('sky-until', String(until))
        })
      }
      onChange()
    },
  }
}
