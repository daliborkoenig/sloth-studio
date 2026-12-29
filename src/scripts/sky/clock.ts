const HALF_DAY = 43_200_000

/** The page's clock. `?at=2026-06-21T05:30` starts it at another moment, `?speed=600` lets it run ten minutes a second. */
export const createClock = (asked: URLSearchParams) => {
  // a day in a second is as fast as it can still be seen
  const speed = Math.min(Math.max(0, Number(asked.get('speed'))) || 1, 86_400)
  const began = Date.now()
  // a moment that cannot be read is now
  let origin = Date.parse(asked.get('at') ?? '') || began
  return {
    speed,
    isFast: speed > 1,
    skipHalfDay: () => {
      origin += HALF_DAY
    },
    /**
     * The moment the sky is drawn for. When the visitor wants the night by day, or the day by night, it is the
     * sky of twelve hours later. A clock that runs fast brings day and night by itself.
     */
    read: (wantsNight: boolean) => {
      const time = origin + (Date.now() - began) * speed
      const clock = new Date(time)
      // taken as local solar time
      const hour = clock.getHours() + clock.getMinutes() / 60 + clock.getSeconds() / 3600
      const dark = hour < 6 || hour >= 18
      if (dark === wantsNight || speed > 1) {
        return { time, hour, night: dark }
      }
      return { time: time + HALF_DAY, hour: (hour + 12) % 24, night: wantsNight }
    },
  }
}
