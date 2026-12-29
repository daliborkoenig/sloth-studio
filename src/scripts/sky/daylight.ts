type Sky = 'day' | 'night'

const root = () => document.documentElement

/** Storage can be switched off: then a choice holds until the page is left. */
const withStorage = <Answer>(ask: (storage: Storage) => Answer) => {
  try {
    return ask(localStorage)
  } catch {
    return undefined
  }
}

/**
 * Day or night comes from the visitor's system until the switch says otherwise. The browser keeps that choice
 * (the head of each page reads it) until the switch is moved back to what the system says. The page's state is on
 * `<html>`, as `data-sky`. `isFixed`: the address or a fast clock decides, not the system.
 */
export const createDaylight = (signal: AbortSignal, isFixed: boolean, onChange: () => void) => {
  const system = matchMedia('(prefers-color-scheme: dark)')
  const systemSky = (): Sky => (system.matches ? 'night' : 'day')
  let chosen = Boolean(withStorage((storage) => storage.getItem('sky') !== null))
  const isNight = () => root().dataset.sky === 'night'
  const set = (sky: Sky) => {
    if (root().dataset.sky !== sky) {
      root().dataset.sky = sky
    }
  }
  system.addEventListener(
    'change',
    () => {
      if (!chosen && !isFixed) {
        set(systemSky())
        onChange()
      }
    },
    { signal },
  )
  return {
    isNight,
    set,
    toggle: () => {
      const sky = isNight() ? 'day' : 'night'
      set(sky)
      chosen = sky !== systemSky()
      withStorage((storage) => {
        if (chosen) {
          storage.setItem('sky', sky)
        } else {
          storage.removeItem('sky')
        }
      })
      onChange()
    },
  }
}
