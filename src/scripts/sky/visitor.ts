// Day and night where the visitor is. Their time zone tells roughly where that is: nobody is asked, and nothing is sent.
// `sunTurn` and `openSky` are also written into the head of the page, as text: they may use nothing from outside themselves.
import { clamp } from '../numbers.ts'
import type { Place } from './astronomy.ts'

/**
 * How far the sun has turned past the place where it stands highest, from -180 to 180 degrees, and how far it can turn
 * until it is dark. `time`: milliseconds since 1970. The formulas are those of astronomy.ts.
 */
export const sunTurn = (time: number, [latitude, longitude]: Place) => {
  const { sin, cos, asin, acos, atan2, min, max, PI } = Math
  const degree = PI / 180
  const day = time / 86_400_000 - 10_957.5
  const mean = (357.528 + 0.9856003 * day) * degree
  const round = (280.46 + 0.9856474 * day + 1.915 * sin(mean) + 0.02 * sin(2 * mean)) * degree
  const tilt = 23.439 * degree
  const ascension = atan2(cos(tilt) * sin(round), cos(round)) / degree
  const declination = asin(sin(tilt) * sin(round))
  const turned = 280.4606 + 360.9856474 * day + longitude - ascension
  // it is light until the sun is 6 degrees under the horizon (civil twilight). A time zone is wide: in Zagreb the sun is up
  // while it still is not in Berlin, whose zone a visitor there may have; by its first light it is right in both
  const turn = (((turned % 360) + 540) % 360) - 180
  const edge =
    (sin(-6 * degree) - sin(latitude * degree) * sin(declination)) /
    (cos(latitude * degree) * cos(declination))
  return {
    turn,
    // near the poles it may stay light or dark: then the other half of the day lasts a few seconds
    ends: min(179.99, max(0.01, acos(min(1, max(-1, edge))) / degree)),
    /** Over the horizon, in degrees. */
    height:
      asin(
        sin(latitude * degree) * sin(declination) +
          cos(latitude * degree) * cos(declination) * cos(turn * degree),
      ) / degree,
  }
}

/**
 * Chooses the sky before the first paint, so that only its own painting is fetched: what the address asks for, else what
 * the visitor chose with the switch while that still holds, else what it is outside. Leaves the place on `<html>`, as
 * `data-place`, for the scripts that come later. The scene is another one at every visit, or what the address asks for.
 */
export const openSky = (places: string, sun: typeof sunTurn, scenes: readonly string[]) => {
  const { dataset, classList } = document.documentElement
  const asked = new URLSearchParams(location.search)
  const wanted = scenes.indexOf(asked.get('scene') ?? '')
  dataset.scene = scenes[wanted < 0 ? Math.floor(Math.random() * scenes.length) : wanted]
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const known = places.split(`;${zone} `)[1]?.split(';')[0]?.split(' ')
  // an unknown zone: on the equator, where its clock says noon at noon
  const [latitude = 0, longitude = new Date(2026, 0).getTimezoneOffset() / -4] =
    known?.map(Number) ?? []
  dataset.place = [latitude, longitude].join()
  let chosen: string | null = null
  try {
    if (Number(localStorage.getItem('sky-until')) > Date.now()) {
      chosen = localStorage.getItem('sky')
    }
  } catch {
    // storage is switched off
  }
  const { turn, ends, height } = sun(Date.parse(asked.get('at') ?? '') || Date.now(), [
    latitude,
    longitude,
  ])
  const isLight = Math.abs(turn) < ends
  dataset.sky = asked.get('sky') ?? chosen ?? (isLight ? 'day' : 'night')
  // under 4 degrees the evening's painting covers the day's: `eveningShare` in looks.ts
  const light = isLight && height < 4 ? 'low' : 'dawn'
  classList.add('js', dataset.sky === 'night' ? 'dusk' : light)
}

/** Where the head of the page has put the visitor; without it on the equator, at the longitude of their clock. */
export const visitorPlace = (): Place => {
  const [latitude = 0, longitude = new Date(2026, 0).getTimezoneOffset() / -4] =
    document.documentElement.dataset.place?.split(',').map(Number) ?? []
  return [latitude, longitude]
}

/** A degree of the sun's turn, in milliseconds. */
const TURN = 240_000

/**
 * The visitor's day in hours of its own: it always gets light at 6 and dark at 18, so that half a day from any light hour
 * is a dark one.
 */
export const dayOf = (time: number, place: Place) => {
  const { turn, ends } = sunTurn(time, place)
  const noon = time - turn * TURN
  const isLight = Math.abs(turn) < ends
  const past = isLight
    ? (6 * turn) / ends
    : Math.sign(turn) * (6 + (6 * (Math.abs(turn) - ends)) / (180 - ends))
  return {
    /** From 0 to 24. */
    hour: clamp(12 + past, 0, 24),
    isLight,
    /** The moment of such an hour on this day; an hour over 24 is on the next. */
    timeAt: (hour: number) => {
      const from = (hour % 24) - 12
      const far = Math.abs(from)
      const turned = far <= 6 ? (far / 6) * ends : ends + ((far - 6) / 6) * (180 - ends)
      return noon + (Math.sign(from) * turned + 360 * Math.floor(hour / 24)) * TURN
    },
    /** When it next gets light or dark. */
    turns: noon + (isLight ? ends : turn < 0 ? -ends : 360 - ends) * TURN,
  }
}
