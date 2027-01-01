import type { Place } from './astronomy.ts'
import { dayOf } from './visitor.ts'

/**
 * The page's clock. `?at=2026-06-21T05:30` starts it at another moment, `?speed=600` lets it run ten minutes a second.
 * A clock that runs fast goes on only with `run`, so that it stands still when the page does.
 */
export const createClock = (asked: URLSearchParams, place: Place) => {
  // a day in a second is as fast as it can still be seen
  const speed = Math.min(Math.max(0, Number(asked.get('speed'))) || 1, 86_400)
  const isFast = speed > 1
  const began = Date.now()
  // a moment that cannot be read is now
  let origin = Date.parse(asked.get('at') ?? '') || began
  let ran = 0
  let held: number | undefined
  const now = () => origin + (isFast ? ran : Date.now() - began) * speed
  const show = (time: number, night?: boolean) => {
    const { isLight } = dayOf(time, place)
    return { time, night: night ?? !isLight, dark: !isLight }
  }
  /** Half a day later, counted so that day and night are equally long: there it is always the other one. */
  const other = (time: number) => {
    const { hour, timeAt } = dayOf(time, place)
    return timeAt(hour + 12)
  }
  return {
    speed,
    isFast,
    run: (seconds: number) => {
      ran += seconds * 1000
    },
    /** Shows another time of the same day, in minutes since midnight; `undefined`: the clock again. */
    hold: (minutes: number | undefined) => {
      held = minutes
    },
    skipHalfDay: () => {
      const time = now()
      origin += other(time) - time
    },
    isDark: () => !dayOf(now(), place).isLight,
    /** How long until it gets light or dark, in milliseconds. */
    untilItTurns: () => dayOf(now(), place).turns - now(),
    /**
     * The moment the sky is drawn for. When the visitor wants the night by day, or the day by night, it is the
     * sky half a day later. A clock that runs fast brings day and night by itself. `dark`: whether it is
     * night then, which differs from `night` only while another time is held.
     */
    read: (wantsNight: boolean) => {
      const time = now()
      const same = isFast || !dayOf(time, place).isLight === wantsNight
      const shown = same ? time : other(time)
      return held === undefined
        ? show(shown, same ? undefined : wantsNight)
        : show(new Date(shown).setHours(0, 0, 0, 0) + held * 60_000, wantsNight)
    },
  }
}

export type Clock = ReturnType<typeof createClock>
