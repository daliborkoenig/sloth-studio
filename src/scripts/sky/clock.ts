const HALF_DAY = 43_200_000

/**
 * The page's clock. `?at=2026-06-21T05:30` starts it at another moment, `?speed=600` lets it run ten minutes a second.
 * A clock that runs fast goes on only with `run`, so that it stands still when the page does.
 */
export const createClock = (asked: URLSearchParams) => {
  // a day in a second is as fast as it can still be seen
  const speed = Math.min(Math.max(0, Number(asked.get('speed'))) || 1, 86_400)
  const isFast = speed > 1
  const began = Date.now()
  // a moment that cannot be read is now
  let origin = Date.parse(asked.get('at') ?? '') || began
  let ran = 0
  let held: number | undefined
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
      origin += HALF_DAY
    },
    /**
     * The moment the sky is drawn for. When the visitor wants the night by day, or the day by night, it is the
     * sky of twelve hours later. A clock that runs fast brings day and night by itself. `dark`: whether it is night
     * at that hour, which differs from `night` only while another time is held.
     */
    read: (wantsNight: boolean) => {
      const time = origin + (isFast ? ran : Date.now() - began) * speed
      const clock = new Date(time)
      // taken as local solar time
      const hour = clock.getHours() + clock.getMinutes() / 60 + clock.getSeconds() / 3600
      const dark = hour < 6 || hour >= 18
      const same = dark === wantsNight || isFast
      if (held !== undefined) {
        const hours = held / 60
        const midnight = new Date(same ? time : time + HALF_DAY).setHours(0, 0, 0, 0)
        return {
          time: midnight + held * 60_000,
          hour: hours,
          night: wantsNight,
          dark: hours < 6 || hours >= 18,
        }
      }
      return same
        ? { time, hour, night: dark, dark }
        : { time: time + HALF_DAY, hour: (hour + 12) % 24, night: wantsNight, dark: wantsNight }
    },
  }
}
